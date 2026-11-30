# BSME Reviewer — Continuous Improvement Log

> This branch is the durable project archive and task board. It is intentionally separate from production and must never be merged into `main`.

## Operating model

- Repository: [Afthen/bsme-reviewer](https://github.com/Afthen/bsme-reviewer)
- Production integration target: `main`.
- Quiz-bee handout source: `pending-aggregates-quiz-bee`.
- The handout branch is read-only for engineering work. Read and reference its files, but do not commit to it, alter its history, or merge it.
- Engineering work happens on dedicated branches and is proposed through separate PRs targeting `main`.
- This branch contains exactly two project files: `conversation.md` (durable findings, decisions, engineering log, and handoffs) and `TASKS.md` (task intake, priorities, statuses, blockers, and user answers). Do not add source code or other general documentation here; never merge the branch.
- Keep all substantive project communication in these two files. The user wants concise, minimal chat updates to keep active work visible and the conversation active; use chat only for brief keepalive pointers and to direct the user to a newly committed Blocked question. Do not flood the chat with per-microtask narration.
- Treat the work as a long-horizon maintenance programme. Make incremental, reviewable changes; do not perform broad speculative rewrites.
- During implementation, run only relevant targeted tests. Run full tests and repository-wide audits at meaningful completion points.
- Keep plans and logs lean: capture durable decisions, constraints, material findings, implementation changes, and verification only. Avoid repeated status narration and elaborate plans for routine micro-tasks; prioritize implementation and tests.
- Preserve independent topic definitions where their engineering assumptions or physical regimes genuinely differ. Refactor avoidable repeated scaffolding and common behavior.

## User's standing requirements

1. Refactor avoidable duplication, including repeated topic-level structures, without collapsing genuinely independent topic definitions.
2. Modernize GitHub Actions to action releases that natively use/support Node.js 24. Do not rely on GitHub's forced runtime transition as the compatibility plan.
3. Dark mode should be substantially darker: target a near-black main background around 5–10% luminance (initial palette exploration: `#0D0D0D` to `#1A1A1A`), with clearly differentiated surfaces and readable contrast.
4. Use `pending-aggregates-quiz-bee` as a read-only source for quiz-bee handouts; it may be consulted when curriculum coverage is relevant. Do not merge this branch.
5. Keep this archive/task-board branch and its PR unmerged; it must contain only `conversation.md` and `TASKS.md`.

## Consolidated repository and early engineering history (2026-11-30)

This section aggregates the initial discovery and early PR-by-PR log. Exact implementation details for later milestones remain in the dated entries below; the archive is intentionally kept useful without repeating every intermediate branch/CI checkpoint.

### Repository baseline and architecture

- Repository: `Afthen/bsme-reviewer`; production target: `main`; native browser ES modules, no bundler.
- Core domains: generated multi-step engineering problems and MCQ bank review. Their engines, persistence, and mastery evidence are intentionally distinct unless an explicit design decision changes a boundary.
- Topic definitions live under `src/topics/`; generated registry/index is derived from the topic tree. Canonical equation identities, unit metadata, schemas, and independent ground truth are source-of-truth concerns.
- Local persistence: generated problem/session state in browser storage; custom MCQ banks in IndexedDB; mastery uses local replica/work-vector storage and portable JSON.
- Main development gates include targeted tests during iteration and full `npm run audit` before PR merge, plus post-merge main verification and deployment checks.
- The separate `pending-aggregates-quiz-bee` branch is a read-only source of supplied PDF handouts. Never modify or merge it.
- Initial repository inspection found Node 22-era workflow/runtime declarations, repeated topic scaffolding, a theme needing a substantially darker surface, and opportunities to improve shared SI/US projections without merging genuinely different physical models.

### Early maintenance and architecture work — aggregated

- **PR #51 — Node 24-native CI and darker theme:** moved project/runtime workflows to Node 24-compatible action releases and established near-black shared theme surfaces. Action manifests were checked for native Node 24 runtime compatibility.
- **PRs #52–60 — topic projections and engineering-domain consistency:** progressively repaired shared topic projection and SI/US contracts across pressure vessels and shafting, introduced/reused canonical relation-unit helpers, and retained topic-specific equations, assumptions, and ground-truth models where physically distinct.
- **CI and branch discipline:** stacked PRs were repeatedly reconciled against their actual dependency graph; stale bases were retargeted, targeted tests were used during iteration, and exact-head full verification was required before merge. Main was re-verified after integrations.
- **Quiz-bee inventory:** supplied handouts cover engineering economics, calculus, trigonometry, geometry, surveying, and transportation engineering. They remain source-only until higher-priority engineering work permits curriculum processing.
- **Duplication policy:** use structural judgment and audits to identify repeated scaffolding; do not create abstractions merely to reduce line count or collapse independent physical models.
- **Theme policy:** dark mode targets a near-black main background with progressively elevated surfaces, readable contrast, and shared tokens; light mode must remain intact.
- **Mastery and portable progress:** later work introduced portable/mergeable mastery records and transfer UI. Formula mastery is tied to canonical equation identities and material-weighted aggregation; MCQ mastery remains a separate evidence domain.
- **Percentage-equivalence and partial-credit work:** grading distinguishes equivalent numeric representations from fully correct variable/unit combinations. Partial attempts remain visible in attempt history and contribute discounted failure evidence; see the detailed follow-up requirements and verified implementation notes below.
- **Performance work:** reproducible baselines and app-level benchmarks were added before optimization. The MCQ mastery snapshot optimization later demonstrated large reductions in batch-selection and summary latency; exact results are retained in the later benchmark log.
- **Physical-domain regression:** the reported negative shaft-bearing span case was traced to physical-domain constraints and regression coverage already present on main. Verify the deployed SHA and reproduction details before proposing duplicate fixes.

### Current long-horizon execution model

The current priority sequence is **1 → 2 → 5 → 4 → 3**: audit retained branches; complete integration/audit/docs alignment; settle unified study experience; then whole-app performance; quiz-bee processing only during eligible verification waits. The detailed current status and task decomposition live in `TASKS.md` on this branch.

## Follow-up requirements — 2026-11-30

### Partial credit for equivalent percentage representations

- Add regression coverage for same-dimensionality answers that are numerically equivalent after a recognized unit scale conversion.
- User-reported case: expected answer 65% but submitted 0.65; this should receive partial (yellow/orange) credit, not incorrect (red).
- Preserve strict rejection for incompatible dimensions and genuinely incorrect values. Audit the complete answer-classification path, including dimensionless ratios and percentage scaling.
- PR #61 (`fix/percentage-answer-partial-credit`) is the first focused fix, stacked on PR #60. Its CI is running; do not claim it is validated until the final head is green.

### Mastery import scope clarification

- The user clarified that portable mastery import should merge both generated-problem mastery and MCQ mastery. Both track the same student's knowledge; preserve any internal storage separation only as an implementation detail.
- The merge must be idempotent across repeated imports and cross-device round trips, not simply add aggregate counters (which would double-count the same history).
- Keep all data local and user-mediated via JSON export/import.

### UI/UX quality bar

- Conversion-factor interactions, alien-factor flags, alternate-solution retry, and mastery review must be polished and coherent, using ChatGPT/Claude-style interaction quality as the reference: clear hierarchy, concise labels, discoverable controls, accessible focus/keyboard behavior, responsive mobile layout, useful empty/error states, and no clutter.
- Treat this as a functional and visual acceptance criterion, not merely a styling pass. Inspect existing interaction patterns and test on narrow/mobile layouts.

### Work sequencing update

- First address and fully validate the reported partial-credit regression.
- Continue the previously authorized mastery portability, alien-factor/alternate-derivation, constant-classification, and performance profiling work in separate engineering PRs.
- Profile before performance changes; preserve correctness and full test coverage.
- Do not merge any PR without explicit user authorization. The archive remains conversation.md-only; the handout branch remains PDF-only/read-only.


#### PR #61 percentage grading — targeted validation

- Added explicit ratio-to-percent recognition: unitless `0.65` against a `65%` target is classified as equivalent-unit/partial credit; explicit `ratio`/`dimless` and `%` annotations are also bridged.
- Added regression coverage for incorrect ratios and incompatible force dimensions.
- One earlier test assertion was invalid because `0.65 bar` genuinely converts to `65 kPa`; the test was corrected to use an incompatible physical dimension rather than treating a valid alternate unit as a grading error.
- Final current-head targeted workflow run 46371422474 passed: **261 passed / 0 failed** in 11.69s. Full suite is deferred to stack-wide validation after the related feature work.
- PR #61 remains open and unmerged, stacked on PR #60.

#### UI/UX inspection notes

- Existing unit converter card already has keyboard controls, accessible labels, modal semantics, focus restoration, and a responsive max-width layout.
- The problem-step CSS still uses broad `transition: all` patterns and legacy small radii in some base rules, while the newer unit card uses more coherent spacing/radii. Consolidate these patterns as part of the alien-factor interaction UI rather than styling it as a disconnected widget.
- Existing `.interactive-unit` spans are clickable but need stronger focus-visible and keyboard affordances; the new factor controls should be real buttons with clear labels and accessible states.


#### PR #62 portable mastery implementation — current validation

- PR #62 (`feat/portable-mastery-merge`) adds v5 source-attributed mastery replicas, per-device revision replacement, vector-clocked work exposure, and idempotent MCQ attempt events.
- Formula mastery records retain source attribution so a device's imported progress is not re-added when the merged export returns to its origin. Work performed on other devices still advances the global exposure vector and decays earlier evidence consistently with the existing model.
- MCQ events use stable device/revision IDs; flattened histories are reconstructed from deduplicated events.
- v4 exports lack device identity. Their import path deliberately uses conservative per-key maxima rather than additive counters; this avoids duplicate inflation but cannot perfectly combine two independent old v4 device snapshots. v5 exports solve this going forward.
- Validation run 46373421672 passed: **261 passed / 0 failed** in 5.03s, including cross-device A→B→C import, repeated import, stale snapshot ordering, malformed-import atomicity, and MCQ mastery merging.
- PR #62 remains open and unmerged, stacked on PR #61. Full test suite and repository audits remain pending for the combined feature milestone.


#### PR #63 mastery transfer UI — targeted validation

- PR #63 (`ux/mastery-transfer-dialog`) adds a preview/confirmation dialog, pre-validates JSON, displays formula and MCQ record counts, explains merge-not-replace behavior, provides inline status/error feedback, enforces a 10 MB limit, and exports via a dated JSON Blob download.
- Sidebar copy now explains that data remains local and JSON is the user-mediated transfer mechanism.
- Targeted run 46373804018 passed: **200 passed / 0 failed** in 0.36s. Browser/mobile visual and keyboard interaction audit remains pending.
- PR #63 remains open and unmerged, stacked on PR #62.


### Variable-aware partial-credit model — 2026-11-30

- User requests partial credit when the numeric answer is correct but it belongs to the wrong variable, in addition to wrong-unit partial credit.
- Build a multi-axis answer classification: numerical match, target-variable match, and unit representation. Explain the exact mismatch in the UI.
- Distinguish an alternate variable that is another required output, a supplied given, or a variable connected in the topic DAG but absent from the current problem. A merely coincidental number or unrelated variable must not earn credit.
- Proposed base point tiers follow the existing golden-ratio convention: wrong variable + wrong compatible unit = phi^-3 (~23.6%); wrong variable + correct unit = phi^-2 (~38.2%); correct variable + wrong compatible unit = phi^-1 (~61.8%); correct variable + correct unit = 100%. Wrong-variable role (other required output / given / DAG-connected but not instantiated) may scale these down further; exact calibration must be tested and documented.
- Preserve the existing percentage/ratio equivalence behavior and reject incompatible dimensions. The answer input currently parses numeric values and optional units; inspect how to identify a variable mismatch without giving credit for accidental numeric collisions.
- PR #61 (`fix/percentage-answer-partial-credit`) passes its targeted CI job on head `87b91932ee9db48bb8e04279ffb07cd6a7f4a8ab`; the workflow's full job was skipped because only targeted tests were selected. Do not describe this as a full-suite pass.


## Working rule clarification — 2026-11-30

- Do not stop a turn or the engineering workstream because one branch/objective has a blocking question. Continue all other independent branches/objectives that can safely progress.
- Collect unresolved questions as work proceeds. Ask the user only when absolutely every remaining branch/objective is blocked; group all questions by topic in one concise, easy-to-answer message with evidence, options, consequences, and a recommendation.
- Resolve questions from repository evidence and established decisions wherever possible; do not ask the user to repeat decisions already made.
- This rule is now added to `docs/continuous-improvement-protocol.md` on PR #54 and applies to all active and future engineering branches. The archive branch remains `conversation.md`-only.


## Continued engineering progress — 2026-11-30

### Partial-credit grading expansion

- PR #61 (percentage-answer-partial-credit) now includes cross-dimension regression cases for length, pressure, and mass scale conversions, in addition to percentage/ratio conversion. The test cases derive expected values through the unit registry and assert that same dimensionality alone does not award credit when the converted value is still wrong.
- PR #64 (variable-aware-partial-credit) builds on #61. It parses explicitly labeled answers such as P = 65 kPa and x: 0.65, and awards role-scaled partial credit only when the named variable exists in the current problem, is connected to the target through the solver DAG, and the value/unit matches that variable.
- Wrong-variable roles: another required output, a supplied given, or a DAG-connected variable not instantiated as a given/required output. Unconnected variables and accidental numerical matches are rejected.
- Scoring uses the existing phi convention: another required variable receives phi^-2 (correct unit) or phi^-3 (compatible wrong unit); a given scales that base by phi^-1; a DAG-only variable scales it by phi^-2. Correct target with a compatible alternate unit receives phi^-1.
- The answer input now explains variable-label syntax, partial-credit amount, and both variable/unit mismatches. Feedback uses status/live-region semantics and responsive styling; reduced-motion disables the shake animation.
- Latest PR #64 head is 36883e64e7a0d2ad1cfd64864371e95b691840e0; CI was triggered and needs final-state inspection. The previous targeted run on e6192c45... passed, but the full job was skipped.

### Performance baseline

- PR #65 (reproducible-baseline-benchmarks) adds deterministic seeded measurements for topic loading, problem generation, and aligned derivation, reporting median/p95 JSON and runtime/platform metadata.
- docs/performance-benchmarking.md specifies Node CPU profiles, one-CPU container runs, Chrome DevTools 4x/6x throttling, mobile viewport scenarios, reduced-motion checks, and physical low-end Android confirmation.
- No speculative optimization has been made; baseline script must be executed and its result recorded before changing hot paths. PR #65 CI currently needs full-suite/audit validation.

### Constant classification

- PR #66 (constant-parameter-classification) adds explicit classes: material property, state-dependent property, environmental parameter, reference property, defining constant, and counting convention.
- Legacy isConstant behavior remains intact for display, unit sampling, and mastery fading. Exact constants are never goals; sampled-only parameters require an explicit _sampledParameters marker before goal selection or fallback.
- Shared specific heats and gravity, selected spring moduli, selected HVAC/combustion properties, atomic/molar reference masses, sigma, and one-cycle convention have classifications.
- This PR deliberately does not claim fixed values are now variable: a physical sampler and dependent-state recomputation remain necessary before any parameter can be marked sampled/goal-eligible.

### Verification and merge gate correction

- Re-auditing earlier PRs revealed that PR #51, #52, and the updated #54 had targeted jobs green but full jobs skipped. These are not merge-ready under the repository protocol.
- To force the workflow's full verification path, PRs #51, #52, #54, #61, #64, and #65 were toggled draft -> ready, triggering ready_for_review full jobs. Monitor the newest run for each exact head SHA.
- PR #53 and #55 each have successful full jobs on their recorded heads; they are stacked, so preserve ancestry and validate the full combined stack before merging or retargeting.
- User explicitly authorized merging only genuinely finished PRs. Do not merge any PR until full verification, duplication/dead-code audits, and dependency/ancestry implications are checked. After any merge, rerun full verification on main.

### Active branches and PRs

- #61 percentage/scale partial credit (base #60)
- #64 variable-aware partial credit and accessible feedback (base #61)
- #65 reproducible performance baselines (base #60)
- #66 constant classification and goal-eligibility gate (base #60)
- #54 continuous-improvement protocol updated with the continue-past-blockers rule
- Continue the outstanding portable mastery JSON merge, alien conversion-factor exclusion/alternate path planner, and full physical parameter sampling work. Keep each objective in its own focused PR.


## Mandatory conversation-log continuity — 2026-11-30

- User explicitly corrected the workflow: updating `conversation.md` is **mandatory, not optional**. This applies to every substantive development session and must not be skipped in favor of relying only on PR descriptions, GitHub commits, or assistant memory.
- Record decisions, design reasoning, active priorities, implementation progress, changed branches/PRs, commit and head SHAs, targeted/full test results, audit results, CI run IDs/status, merges, blockers, and handoffs. Keep entries concise but sufficient for another agent/session to resume without reconstructing the entire chat.
- Update the archive during the work, not merely at the end of a long task; before handing work to another agent, switching branches/objectives, or reporting a material milestone, ensure the log reflects the current state.
- The archive branch remains strictly isolated: its only tracked project file is `conversation.md`; never add source code or general documentation there, and never merge the archive branch.
- This rule supersedes any wording that could be interpreted as making conversation logging discretionary. It must be explicit in the continuous-improvement protocol, development workflow, and parallel-agent collaboration guide, and applies to ChatGPT, Claude, and all future contributors.

### Current engineering state at time of correction

- Urgent physical-domain/value-first generation fix PR #71 was merged to `main` as `5c61d340eccf8b653cbcea1933b3405c2a52a9d7`. Its exact PR-head full verification/audit and targeted tests passed; post-merge main runs #46387789893 and #46387789942 were observed successful.
- PR #53 (thin-walled pressure-vessel canonical-SI projection) is open on `refactor/pressure-vessel-si-projection`, head `817f648a1feb3f4b3a06a9248e174f6f0aedec44`; targeted CI passed and full verification run #46388580483 was still in progress at last inspection.
- PR #70 (preserve independent US pressure-vessel source scenarios) is stacked on #53, branch `fix/pressure-vessel-preserve-us-scenarios`, head `403e073d108fbaaedd830ab6c6dbba0aec78b878`. Preserve its dependency ancestry; do not merge independently of its base.
- PR #58 (centralize SI/US relation unit variants) is open on `refactor/relation-system-units`, latest inspected head `c9c250578410f610b6cf2cbdc72cc51f0df49d05`. An earlier run failed because the required `systemUnitVariants` export was missing at that run's SHA; subsequent targeted run #46388723547 passed while full verification was still in progress. Inspect the latest source and exact-SHA CI before proceeding; do not infer that the full job passed.
- PR #50 remains the conversation archive PR. Continue committing only `conversation.md` to its branch; do not merge it.


## Mandatory logging rule — implementation handoff — 2026-11-30

- User correction acknowledged: `conversation.md` updates are mandatory, not optional. The requirement is now recorded in this archive itself.
- Archive commit: `6b1142d06ca9cce6c779ef5d53b8464e0335e993`; PR #50's changed-file inventory was checked and still contains only `conversation.md`.
- PR #54 (continuous-improvement protocol) is already merged. A dedicated documentation branch `docs/mandatory-conversation-log` was created from main `5c61d340eccf8b653cbcea1933b3405c2a52a9d7`.
- PR #72: https://github.com/Afthen/bsme-reviewer/pull/72 — adds the mandatory logging rule to `docs/continuous-improvement-protocol.md`, `docs/development.md`, and `docs/ai-collaboration.md`. Latest branch head at this log update: `f7a17e137afafa07eca5462976162bfec8330d01`; compare against main: 3 commits ahead / 0 behind; changed files: docs/ai-collaboration.md, docs/continuous-improvement-protocol.md, docs/development.md. CI runs currently reported: #46389940185 in_progress/pending.
- PR #67 (parallel-agent collaboration guide) was merged at `0f6ac65e0c226d8b4313cc2a7935534b74ac8a63`. Its original CI had targeted success and full job skipped. Subsequent mandatory-log wording added after merge is included in PR #72 so main receives the updated collaboration guide as well.
- This documentation-only PR changes no application code; no code tests were run. CI must be observed to terminal before calling it validated.
- Next: monitor PR #72 CI to completion, review the final diff, then continue independent engineering work. Keep Claude's task allocation separate from the ongoing pressure-vessel and relation-unit PRs; require Claude's handoff facts to be entered here before treating its session as handed off.


## Relation unit variants integration — 2026-11-30

- PR #58 `refactor: centralize SI/US relation unit variants` was reviewed against the current main diff (8 changed files: shared relation builder, six Powerplant relation modules, and equation-model tests). The helper centralizes SI/US unit maps and retains optional US-specific formula/TeX overrides; callers remove duplicated local helper functions.
- Exact final PR head `c9c250578410f610b6cf2cbdc72cc51f0df49d05` had targeted and full CI jobs successful in workflow run #46388723547. PR was mergeable and merged with squash as `019c20cb18fa510b06c251a5851681adfb3c51c9`.
- Main is now at `019c20cb18fa510b06c251a5851681adfb3c51c9`. Post-merge push workflows #46390295637 and #46390295745 were both in progress at last inspection; do not call the integration audited until both reach terminal success.
- PR #53 exact head `817f648a1feb3f4b3a06a9248e174f6f0aedec44` has targeted and full jobs successful in run #46388580483. Its current diff against main is three files (thin-walled cylinder/sphere SI-first projection and system contract test). PR #70 remains stacked on the earlier #53 head and needs dependency review/revalidation after #53 merges.
- PR #58's previous missing-export failure was on an earlier SHA; current head includes `export function systemUnitVariants` and the final exact-SHA full and targeted jobs passed.
- PR #72 mandatory-conversation-log docs PR has head `f7a17e137afafa07eca5462976162bfec8330d01`; CI run #46389940185 was in progress at last inspection. It now includes the AI collaboration guide in addition to the protocol and development workflow.


## Thin-walled pressure-vessel stack integration — 2026-11-30

- PR #53 passed targeted and full verification on exact head `817f648a1feb3f4b3a06a9248e174f6f0aedec44` (run #46388580483). Review confirmed it introduces canonical-SI calculation/projection for the two thin-walled vessel systems and restores SI/US projection coverage.
- PR #53 was merged using a merge commit (not squash) to preserve the stacked dependency ancestry required by PR #70. Merge commit: `6c70ee90729213e1d19978d90ad9d15e6b787689`.
- PR #70 was retargeted from `refactor/pressure-vessel-si-projection` to `main`. Its exact head remains `403e073d108fbaaedd830ab6c6dbba0aec78b878`; current comparison to main is three files (cylinder system, sphere system, system contract tests). Its earlier targeted/full CI runs #46383474097 and #46383286449 were successful on the stacked base. Retargeted-base CI must be checked again before merge.
- The reason for preserving #70: #53's canonical-SI projection by itself would collapse previously distinct US source cases into SI source values. #70 explicitly restores independent US source dimensions, pressures, and material inputs while calculating each case in canonical SI. The combined result, not #53 alone, preserves the intended physical scenarios.
- Main is now at `6c70ee90729213e1d19978d90ad9d15e6b787689`. Post-merge CI for the preceding #58 integration was still running at last check; the #53 merge also requires exact-main full verification.


## PR #70 retarget verification — 2026-11-30

- PR #53 is merged; PR #70 is now based on `main` at `6c70ee90729213e1d19978d90ad9d15e6b787689`. Its diff remains exactly the three intended files: cylinder system, sphere system, and topic system contract tests. The updated PR metadata reports mergeable.
- The previous #70 head's tests passed on its stacked base, but base retargeting required fresh exact-head validation. To trigger the repository's synchronize CI path without changing source content, an empty verification commit was added: `5ab3ee2afb6a48e46f5e256118bdc10d53f43f65` (parent `403e073d108fbaaedd830ab6c6dbba0aec78b878`, same tree). No source files changed.
- PR #72 mandatory logging documentation CI run #46389940185 completed successfully (targeted success; full success). The latest archive update triggered an archive PR run, which is not a merge target; archive branch remains one-file-only.
- Main CI for #58's merge was cancelled when #53 was merged; new exact-main runs #46390624821 and #46390625951 were in progress for main SHA `6c70ee90729213e1d19978d90ad9d15e6b787689`. Continue monitoring them.
- PR #70's fresh CI run for head `5ab3ee2afb6a48e46f5e256118bdc10d53f43f65` had not appeared immediately after the push; poll Actions and do not merge until the exact-head full/targeted checks are terminal green.


## Parallel stack integration continued — 2026-11-30

- PR #70 retargeted to main after #53 merged. Its source diff remains the intended three files; empty validation commit `5ab3ee2afb6a48e46f5e256118bdc10d53f43f65` triggers fresh exact-head checks. Targeted job passed; full job in run #46390832108 remained in progress. Earlier stack-base runs #46383474097 and #46383286449 passed.
- PR #55 (ASME shaft design canonical-SI projection) was also retargeted from the now-merged #53 branch to main. Its exact source diff is two files: ASME shaft system and topic-system contract tests. New validation commit: `158d15279da52f7df322a97e0169c0135c74d1e4`. Earlier stack-base runs #46366087225 and #46365634191 passed; fresh exact-head workflow was not yet visible at this log update. Preserve its ancestry for downstream #56, #57, #59, and #60.
- Main build/deploy run #46390624821 completed successfully at main SHA `6c70ee90729213e1d19978d90ad9d15e6b787689`. Main full verification run #46390625951 was still in progress.
- PR #72 exact head `f7a17e137afafa07eca5462976162bfec8330d01` passed full and targeted CI in run #46389940185; merge remains pending while main verification and the integration batch are monitored.


## Independent US pressure-vessel source scenarios merged — 2026-11-30

- PR #70 passed both targeted and full verification on its exact retargeted head `5ab3ee2afb6a48e46f5e256118bdc10d53f43f65` (run #46390832108), and was mergeable against main.
- PR #70 was squash-merged as `341290194d889d6a470344d670e3527abc7371ca`. This completes the #53/#70 pressure-vessel stack: SI and US retain distinct source inputs, each system's calculations run in canonical SI, and outputs project to the requested unit system.
- Main is now `341290194d889d6a470344d670e3527abc7371ca`; post-merge push verification run #46391883792 was in progress at last inspection.
- PR #55 retargeted branch head `158d15279da52f7df322a97e0169c0135c74d1e4` has targeted CI passed and full CI #46391406146 still in progress. It remains the first PR in the downstream shafting stack.
- Independent review of PR #66 found a root-cause eligibility bug: `isGoalEligibleParameter` looked only in topic-local `varsDb`, while shared constants may exist only in `CONSTANTS_DB`. This allowed shared exact/sampled-only constants to appear eligible when the topic omitted duplicate metadata. Fixed by resolving local metadata first, then shared registry metadata; added regressions for shared `g` and `c_pa` with and without per-problem sampling markers. Commits: `1500d61e04900cde26756ad330b6a4f15d0ed5bd` (source), `e773ad04da64da49a748f1723b63887098fc1e4c` (tests), `e93db715afd2892b3cbf8a3efc7af04348e31ef8` (documentation). The exact latest head's CI run #46391816055 was in progress; preceding head #e773ad0... targeted/full CI run #46391759254 passed.
- PR #72 mandatory conversation-log documentation remains open and exact-head CI passed in #46389940185. Merge is still pending.


## Documentation discoverability and exact CI updates — 2026-11-30

- PR #72 now also indexes `docs/continuous-improvement-protocol.md` in the README documentation table. Latest docs branch head: `7432e8cd5541ac393e76745e0c65b9a4e949a362`. The README, Engineering Philosophy, Development Workflow, and relevant protocol were reviewed on the branch before the README edit. The new commit changes documentation only; its workflow run(s): #46392092772 in_progress/pending.
- PR #66 constant-classification correction: latest code/test head `e773ad04da64da49a748f1723b63887098fc1e4c` passed targeted and full verification in run #46391759254. A subsequent docs-only commit `e93db715afd2892b3cbf8a3efc7af04348e31ef8` had targeted success and full skipped in #46391816055. The code/test changes are covered by the successful full run; no source change occurred after that run.
- PR #55 latest exact head `158d15279da52f7df322a97e0169c0135c74d1e4`: targeted success, full job #46391406146 still in progress. Main after #70 merge is `341290194d889d6a470344d670e3527abc7371ca`; post-merge build/full verification run #46391883792 was still in progress.
- PR #70 exact head `5ab3ee2afb6a48e46f5e256118bdc10d53f43f65` had both targeted and full success (#46390832108) and was merged as `341290194d889d6a470344d670e3527abc7371ca`.


## ASME shaft stack conflict resolution — 2026-11-30

- PR #55's initial retargeted head `158d15279da52f7df322a97e0169c0135c74d1e4` passed targeted and full CI (#46391406146), but GitHub reported the PR as dirty after #70 had merged because both branches touched `test/topic_system_contract_test.js`.
- Resolved the overlap by retaining the current main version of the shared contract test file (including #70's independent US vessel cases) and appending the ASME shaft regression block. Then explicitly merged current main into the PR branch while preserving both histories.
- New sync commit/head: `1f69db99b92c20d50e4c38dcbf48e282596d7eae`; merge base now equals current main `341290194d889d6a470344d670e3527abc7371ca`; comparison shows 8 commits ahead, 0 behind, only two changed files; PR #55 now reports mergeable true.
- Fresh exact-head workflow #46392464586 was in progress at last check. The earlier green run does not replace validation of this merged-main tree.
- Main post-#70 run #46391883792 and full verification #46391883854 were still in progress at last inspection; keep monitoring.


## Constant goal-eligibility follow-up — 2026-11-30

- Continued the PR #66 audit after identifying the shared-registry fallback bug. A second architectural gap was found: the existing gate only applied `sampled-only` when legacy `isConstant` was true, even though the project intentionally separates behavioral compatibility from scientific classification.
- Corrected `isGoalEligibleParameter` so `goalEligibility: "never"` always rejects, `goalEligibility: "sampled-only"` always requires the current system's `_sampledParameters` Set (regardless of `isConstant`), and legacy `isConstant` values without an explicit opt-in remain excluded.
- Added regression coverage for shared registry-only `g` and `c_pa` plus a non-constant `ambient` parameter marked sampled-only. Updated `docs/constant-classification.md` to state that the goal policy is independent of `isConstant`.
- PR #66 latest head: `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0`; fresh workflow #46392727883 was pending at last inspection. Earlier code/test head `e773ad04da64da49a748f1723b63887098fc1e4c` passed full and targeted CI (#46391759254), but the second logic correction requires its own targeted and full validation.
- PR #55 exact head `1f69db99b92c20d50e4c38dcbf48e282596d7eae` has targeted success and full job still running (#46392464586); mergeability now true after explicitly syncing current main and reconciling the shared topic test file.
- PR #72 latest README-indexed docs head `7432e8cd5541ac393e76745e0c65b9a4e949a362` reports mergeable true; full verification run #46392092772 remained in progress.


## Mandatory logging documentation validation — 2026-11-30

- PR #72 latest README-indexed head `7432e8cd5541ac393e76745e0c65b9a4e949a362` completed both targeted and full CI successfully in run #46392092772. It is mergeable against main and includes the protocol, development workflow, AI collaboration guide, and README index entry.
- Main post-#70 verification run #46391883854 completed full audit successfully; build/deploy run #46391883792 completed successfully. Main SHA at that point: `341290194d889d6a470344d670e3527abc7371ca`.
- PR #55 exact head `1f69db99b92c20d50e4c38dcbf48e282596d7eae`: targeted passed; full test stage reported 737 passed / 0 failed and was proceeding through jscpd/Knip audit in run #46392464586.
- PR #66 latest head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` targeted run #46392727883 was still in progress; its full job was skipped by the older branch workflow condition, so a ready_for_review trigger is required after targeted success to obtain a full audit on this corrected head.


## Mandatory conversation logging rule merged — 2026-11-30

- PR #72 passed targeted and full CI on exact head `7432e8cd5541ac393e76745e0c65b9a4e949a362` (run #46392092772) and was squash-merged as `cf433f19d3dad383d75204d82aff02ca8b17f9da`.
- The mandatory conversation-log rule is now on main in `docs/continuous-improvement-protocol.md`, `docs/development.md`, and `docs/ai-collaboration.md`; README indexes the protocol. It requires updates to this archive for every substantive engineering session, with the maintainer accountable and parallel agents supplying handoff facts.
- Main is now `cf433f19d3dad383d75204d82aff02ca8b17f9da`. Post-merge workflow runs: #46393112818 in_progress/pending; #46393112728 in_progress/pending; continue monitoring to terminal.


## Current verification checkpoint — 2026-11-30

- PR #72 has been merged; main commit `cf433f19d3dad383d75204d82aff02ca8b17f9da`. Post-merge main runs #46393112818 (full) and #46393112728 (build) were still in progress at last inspection.
- PR #55 full job #46392464586: npm test completed with **737 passed / 0 failed** in 243.95s. jscpd completed over 323 files with 53 clone pairs / 582 duplicated lines (1.59%); the audit then invoked Knip. Workflow API still reported the full job in progress, so do not claim full audit success until terminal completion is observed. Targeted job passed.
- PR #66 latest head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` targeted job passed in #46392727883; full was skipped because its inherited workflow only runs full verification on ready_for_review. Toggled draft -> ready_for_review to trigger exact-head full run #46393202812 (queued at last check).
- PR #55's source/test changes have not yet been merged; its explicit current-main sync head is `1f69db99b92c20d50e4c38dcbf48e282596d7eae` and PR reports mergeable true. Merge only after full audit terminal success.


## ASME shaft design stack merged — 2026-11-30

- PR #55 exact head `1f69db99b92c20d50e4c38dcbf48e282596d7eae` passed targeted and full verification in #46392464586. Full audit reported 737 tests passed / 0 failed, jscpd 323 files with 53 clones / 582 duplicated lines (1.59%), and the audit job completed successfully (including Knip).
- PR #55 was merged with a merge commit to preserve downstream stack ancestry: `e19317adfa5e8f2ae3d1ecf18eb7dc670b5f7f4d`.
- Main is now `e19317adfa5e8f2ae3d1ecf18eb7dc670b5f7f4d`; post-merge workflows: #46393403058 pending/pending; #46393403068 pending/pending.
- Next dependency in the shaft stack is PR #56 (shaft fatigue canonical-SI). Retarget it to main, explicitly reconcile shared tests with current main if needed, trigger fresh exact-head validation, and preserve ancestry for PR #57 and later #59/#60.
- PR #66 exact-head full workflow #46393202812 was in progress at last check after ready_for_review trigger; continue monitoring its full audit.


## Shaft fatigue branch retarget and reconciliation — 2026-11-30

- PR #56 (shaft fatigue canonical-SI projection) was retargeted from merged PR #55 to main. Its original branch head `01124fa1d4c4913d54473a680dbf2d1dbe7397f4` was based on #55's earlier head and its shared topic-system contract test file lacked the subsequent #70/#55 tests.
- Reconciled by preserving current main's `test/topic_system_contract_test.js` (including vessel and ASME regression coverage), appending only the shaft-fatigue regression block, and retaining the branch's fatigue system implementation. Explicitly merged current main into the branch with commit `83a7f587d878734a2cd324e9bd63037f150abfda`.
- PR #56 now compares to main with only two intended files (fatigue system and topic-system contract tests), 4 commits ahead / 0 behind; raw GitHub API reports mergeable true, mergeable_state unstable pending checks. Fresh CI was not yet visible immediately after the branch push.
- Main post-#55 commit `e19317adfa5e8f2ae3d1ecf18eb7dc670b5f7f4d` has post-merge workflows #46393403058 and #46393403068 pending/in progress at last inspection.
- PR #66 latest head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` full verification run #46393202812 was in progress after ready_for_review trigger.


## Constant classification verification — 2026-11-30

- PR #66 corrected goal eligibility to resolve metadata from local topic varsDb or shared CONSTANTS_DB and to enforce `sampled-only` independent of legacy `isConstant`.
- Exact head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` passed its full audit in workflow #46393202812 after ready_for_review trigger. The earlier targeted run #46392727883 also passed. This verifies the shared-registry and policy-independence regression tests.
- PR #66 remains stacked on #60; do not retarget or merge until its dependencies #55/#56/#57/#59/#60 are integrated and its branch is reconciled with the current main tree.
- PR #56 exact head `83a7f587d878734a2cd324e9bd63037f150abfda` targeted job passed; full audit in #46393599875 remains in progress.
- Main post-#55 verification: build/deploy #46393403068 and full audit #46393403058 remained in progress.


## Main and constant-classification audit checkpoint — 2026-11-30

- Main at `e19317adfa5e8f2ae3d1ecf18eb7dc670b5f7f4d` completed its post-#55 full repository audit successfully in #46393403058. The separate Pages build/deploy workflow #46393403068 still had its `npm test` step in progress; monitor it to terminal.
- PR #66 exact head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` completed full verification successfully in #46393202812; the run was triggered through ready_for_review because its inherited workflow only runs full verification on that event. Targeted verification also passed.
- PR #56 exact head `83a7f587d878734a2cd324e9bd63037f150abfda` targeted tests passed; full verification #46393599875 remained in progress.


## Shaft fatigue merged; remaining vessel stack revalidated — 2026-11-30

- PR #56 exact head `83a7f587d878734a2cd324e9bd63037f150abfda` passed targeted and full verification in #46393599875 and was mergeable cleanly. It was merged with a merge commit to preserve downstream ancestry: `eecc7d74909d2dff77c166fe48c6da94a8c04872`.
- PR #57 (ASME shells/heads and thick-walled cylinders) was retargeted from merged #56 to main. Its shared test file was reconciled by preserving current main's thin-wall, ASME shaft, and fatigue regression tests, then appending only the two PR57 tests. The two pressure-vessel system implementations were preserved from its branch.
- PR #57 sync commit/head: `572fe15c7372d26597470e60ed1ad0374ec0f6fe`. Comparison to main: 5 commits ahead, 0 behind, only three intended files (two system files and contract tests); raw GitHub API reports mergeable true. Fresh exact-head workflow #46394666714 is in progress.
- Main is now `eecc7d74909d2dff77c166fe48c6da94a8c04872`; post-#56 workflow runs: #46394541588 in_progress/pending; #46394541681 in_progress/pending.


## Post-fatigue merge verification — 2026-11-30

- Main after PR #56 merge (`eecc7d74909d2dff77c166fe48c6da94a8c04872`) completed its full repository audit successfully in #46394541588. The separate Pages build workflow #46394541681 remained in progress at last check.
- PR #57 exact head `572fe15c7372d26597470e60ed1ad0374ec0f6fe` has targeted success; full audit #46394666714 remained in progress.


## Integration-target correction for PR #57 — 2026-11-30

- Rechecked GitHub PR metadata after merging PR #57. Its original base was still `refactor/shafting-fatigue-si`, not `main`; therefore the merge commit `e008692ea30c7f956c69a3045cf0471bc5f2c78d` advanced that stacked base branch rather than main. PR #57 is closed as merged into its dependency branch, but its code is not yet integrated into main. Do not report it as a main merge.
- The stacked branch `refactor/shafting-fatigue-si` now points to the PR #57 merge commit and contains main `eecc7d74909d2dff77c166fe48c6da94a8c04872` plus the PR #57 pressure-vessel changes. It is expected to compare to main as only the two PR #57 system files plus `test/topic_system_contract_test.js`.
- PR #59 branch `refactor/shafting-overhung-si` was synced using `e008692...` as its parent, so it currently contains both PR #57 and PR #59 changes. Its intended dependency base is `refactor/shafting-fatigue-si`; retarget PR #59 there to restore a focused overhung-only diff.
- Recovery plan: open a new PR from `refactor/shafting-fatigue-si` to `main` for PR #57's three-file change; retarget PR #59 to `refactor/shafting-fatigue-si` so its diff is only overhung shaft system + test. After the new #57 integration PR merges with ancestry preserved, retarget #59 to main and revalidate its exact head.
- This is a branch-targeting correction, not lost work. PR #57 exact head `572fe15c7372d26597470e60ed1ad0374ec0f6fe` passed targeted and full CI in #46394666714; PR #59 current branch head `1aa7506dad16564d868d1efec8bc0bd328711603` contains the combined tree and its workflow #46395515918 was in progress at last inspection.


## Pressure-vessel integration corrected and overhung PR retargeted — 2026-11-30

- PR #73 (integration of the previously stacked PR #57 pressure-vessel SI work) was validated on exact head `0221ba846c095b365414d4489d6b623f85364caf`: full + targeted workflows in #46396016877 both succeeded. It was marked ready and merged to main with merge commit `b90bec3e0c4c1260d0f4d959423e23c31e6de49a`.
- Main is now `b90bec3e0c4c1260d0f4d959423e23c31e6de49a`. Post-merge main full audit #46399259292 and build #46399259321 were in progress at last inspection.
- PR #59 (overhung shaft SI) has now been retargeted to main and synchronized to main's exact current ancestry with merge commit `ca3cdf96869541560abe54909356278cdc64b389`. Its diff against main is focused to exactly two files: overhung system implementation and topic-system contract tests. GitHub reports mergeable clean; fresh exact-head run #46399341069 was queued at last inspection.
- PR #59 body updated to reflect the corrected dependency and exact head. PR #60 and PR #66/#65/#61 remain downstream of the torsional-vibration stack; preserve their ancestry while finishing #59.


## Branch cleanup requirement and physical-domain audit — 2026-11-30

- User reiterated that merged source branches should be pruned promptly, with no need for a conversational acknowledgement. Added safe branch-cleanup policy to `docs/ai-collaboration.md` and `docs/development.md` on branch `docs/branch-hygiene`; draft PR #74 targets main (head `25467f34f31d1f4d3aae30fcc79f4b3bde578e81`). Policy explicitly protects archive/handout branches and stacked dependency refs; closed PRs are not assumed merged to main.
- Verified urgent physical-domain fix PR #71 is merged to main at `5c61d340eccf8b653cbcea1933b3405c2a52a9d7`; exact-head full CI #46387001205 succeeded. The fix includes `src/core/physical_constraints.js`, runtime validation in `problem_gen.js` (source state, derived solver outputs, equation constraints, topic constraints), positive domains for shaft span variables, and topic inequalities `a < L`, `b < L` with mixed-unit comparison. Its regression tests explicitly reproduce L=600 mm, b=239.747 cm, a=-1797.47 mm and assert rejection. The current main history contains this merge (29 commits ahead, 0 behind from that merge SHA).
- Main after pressure-vessel integration is `b90bec3e0c4c1260d0f4d959423e23c31e6de49a`. Its post-merge full audit #46399259292 was still in progress; build #46399259321 build stage passed and deploy was queued.
- PR #59 current head `ca3cdf96869541560abe54909356278cdc64b389` is synchronized to main and has only overhung-system + contract-test changes. Targeted CI succeeded in #46399341069; full job remained in progress.
- PR #73 was exact-head green (#46396016877 full + targeted) and merged to main. Its source branch is now a safe cleanup candidate once no open PR depends on it; however connected GitHub tools expose branch create/update but not ref deletion, so actual branch deletion cannot yet be performed from this integration. Do not claim cleanup without confirmation.


## Branch hygiene, end-to-end physical regression, and overhung review — 2026-11-30

- PR #74 (safe merged-branch cleanup policy) passed full CI #46399891956 and was squash-merged to main as `0d9744c1d5111cbb02d2f1fd5f12852f5ff58bf7`. Its post-merge main full/build workflows were later superseded by the next main commit.
- Added an end-to-end generation regression for the exact bearing givens `L = 600 mm`, `b = 239.747 cm`. It injects that physically impossible source state through `generateProblem` and asserts the generator rejects it at the topic-constraint boundary. Exact test head `923105a96cf66f8918570eac10282c0c573852d5` passed targeted + full in #46400474315 and was squash-merged to main as `d290386466b6a8dc053605633ae6d9e035c4712b`.
- PR #59 review found an important stacked-branch regression before merge: its original contract-test file had replaced the ASME shells/heads and thick-cylinder tests with the overhung test. Rebuilt the branch test file from current main plus only the overhung regression, preserving every existing test. The resulting diff adds 50 lines and deletes 0 in the test file. Current PR #59 head is `85a4b4b570d6427bd8eae8595d9518c71d078ffa`; targeted passed in #46401249932 and full verification was in progress. The earlier green head `c7dd0db...` is superseded and must not be used for merge.
- Main after the exact end-to-end regression merge is `d290386466b6a8dc053605633ae6d9e035c4712b`; post-merge full audit #46401179697 and build #46401179650 were in progress at last check.
- Safe-to-delete merged branch candidates, after checking no open PR uses them as head/base: `docs/branch-hygiene`, `refactor/shafting-fatigue-si`, `docs/mandatory-conversation-log`, `fix/physical-domain-constraints`, `fix/pressure-vessel-preserve-us-scenarios`, `refactor/hvac-dryers-canonical-si`, `refactor/shafting-rigidity-strength-si`, `docs/parallel-agent-collaboration`, `refactor/relation-system-units`, `refactor/pressure-vessel-si-systems`, `refactor/shafting-si-projection`, `docs/continuous-improvement-protocol`, `refactor/pressure-vessel-si-projection`, `refactor/topic-system-projection`, `maintenance/node24-runtime-and-dark-theme`. Retain `conversation/continuous-improvement`, `pending-aggregates-quiz-bee`, and every active stacked branch.
- The connected GitHub toolset currently exposes branch creation and ref updates but no branch-ref deletion action. The cleanup list is verified and documented, but actual deletion must wait for a supported delete-ref action or manual GitHub cleanup; do not move refs to fake SHAs or claim they were deleted.


## Overhung shaft integrated; torsional stack advanced — 2026-11-30

- PR #59 exact head `85a4b4b570d6427bd8eae8595d9518c71d078ffa` passed targeted + full CI in #46401249932 and was merged to main with merge commit `64c3cd30f87c029210a48981c3c89b7e29505439`. Its test diff adds the overhung regression (50 lines) and removes no existing contract tests.
- PR #60 (torsional vibration) was retargeted from the old overhung stack to main. Its branch was rebuilt from current main plus only the torsional-vibration system implementation and regression block. New head `f7f83037caaa06156ba2f6e750233396d48686de`; compare to main is 3 commits ahead / 0 behind and exactly two files, with 48 test lines added and no test deletions. Exact-head CI #46402069852 was in progress at last inspection.
- Main after PR #59 is `64c3cd30f87c029210a48981c3c89b7e29505439`; post-merge full audit #46402008572 and build #46402008558 were in progress.
- The just-merged branch `refactor/shafting-overhung-si` is now a safe cleanup candidate because PR #60 was also retargeted to main; retain the active torsional branch `refactor/shafting-torsional-vibration-si` because PR #60 is its head and PRs #61/#65/#66 depend on it.


## Torsional integration and downstream stack reconciliation — 2026-11-30

- PR #60 torsional vibration exact head `f7f83037caaa06156ba2f6e750233396d48686de` passed targeted + full CI in #46402069852 and merged to main as `f4d342ebca76ec91b217de33747664eab39628af` (merge commit preserves stack ancestry). Post-merge main full/build runs #46403741357 and #46403741419 were in progress at last inspection.
- PR #61 ratio-to-percent partial credit was retargeted to main and synchronized with current main. Exact head `ccae154906b00f6d7c52a72b8efa05f02b34ff40`; diff is exactly `src/ui/problem_view.js` and `test/unit_catalog_test.js`, both additions-only. Exact-head run #46403820540 was in progress.
- PR #62 portable mastery merge was synchronized to current PR #61 head `ccae154...`; new head `6009a26c8f705b922bc23e9c5334de4910fc8b58`; diff limited to mastery engine/storage, MCQ engine, and taxonomy tests. Exact-head run #46403958489 was in progress.
- PR #64 variable-aware partial credit was synchronized to the current PR #61 base. New head `66b5ccfcd4c5897620859cddf35a06235b39af62`; its problem-view file retains the ratio-to-percent logic, and its tests are composed from PR #61's ratio tests plus PR #64's variable-label tests. Diff limited to problem view, problem CSS, and unit-catalog tests. Exact-head run #46404092280 was in progress.
- PR #63 mastery-transfer UI was synchronized to current PR #62 head `6009a26...`; new head `71022981cf4462f7c048dcba379d8c59347fa2f3`; diff limited to app.js, index.html, and modal CSS. Fresh validation queued/in progress.
- PR #65's original stacked branch included unfinished torsional ancestry, so it was closed as superseded and must not be merged. Its benchmark deliverables were recreated on clean main-based PR #76, branch `perf/benchmark-baseline-main`, head `493afede65eccc7c315dc2626ef43106d1125281`. It preserves Node >=24 and adds only benchmark docs, package script, and benchmark script. Exact-head full workflow #46403560337 was in progress.
- PR #66's original stacked branch also depended on unfinished torsional ancestry, so it was closed as superseded. Its constant-classification deliverables were recreated on clean main-based PR #77, branch `feat/constant-classification-main`, head `6fbd344396eb4f596cfc1c825585503107d748bd`. The generator patch was layered onto current main so physical-domain checks remain intact; schema metadata and tests were ported. Targeted run #46403477462 passed; exact-head full run #46403660386 was in progress.
- Do not merge the old PR #65/#66 branches. The new clean PRs #76/#77 are the intended integrations.


## Parallel PR verification cadence and aggregates handout status — 2026-11-30

### User's updated merge protocol

- Each completed PR must receive its own final full repository verification on the exact head SHA; the PR full CI job is `npm run audit`. Merge only after that run reaches terminal success.
- Independent PRs may run their full suites concurrently. After a merge, allow the normal main-branch full verification to run, but do not wait for it before merging another dependency-ready PR whose own exact-head full run is green.
- Monitor main runs; if one later fails and indicates an integration regression/shared failure, pause affected merges and fix the root cause. Once the PR queue is drained, let the latest main full verification finish and confirm green.
- This rule was documented in PR #78, branch `docs/parallel-pr-verification-cadence`, head `e87e02ff48d65cbb9cf4cd082ea30318039cdf1f`; its full CI #46404945179 was in progress at last inspection.
- User also reiterated that merged source branches should be pruned. Safe deletion requires confirming the actual merge target and checking that no open PR or stacked branch uses the branch. The connected GitHub tools expose no delete-ref action; do not fake deletion by moving refs. Use Git CLI/manual GitHub branch deletion for verified candidates.

### Aggregates quiz-bee handout status

- `pending-aggregates-quiz-bee` remains protected/read-only. Compared with current main `d2f8dc8fdb340d4b5001a12deba7632cbcb2d97d`, its only diff is exactly 35 added PDF files under `pending aggregates quiz bee/`; it changes no application, documentation, or workflow files. The other code/docs visible in its tree are inherited from its parent snapshot, not new handout-branch changes.
- The 35 PDFs cover Algebra (7), AggregatES 2023 typewritten Q&A, Analytic Geometry (3), Differential Calculus sets and solutions, Integral Calculus sets, Engineering Economics (3), plane/spherical trigonometry, plane/solid geometry, Surveying (4), and Transportation Engineering.
- There is no recorded extraction, deduplication, topic mapping, solution verification, or curriculum integration yet. It is a source archive, not an in-progress topic implementation. Do not merge or modify this branch.

### PR verification and integrations

- PR #61 ratio-to-percent partial credit: exact head `ccae154906b00f6d7c52a72b8efa05f02b34ff40`, full and targeted jobs passed in #46403820540; merged to main as `691941cf38a614ef9aaf6d18700eb4c641793942` without waiting for main's post-merge workflow.
- PR #77 constant/sampled-parameter classification: exact head `6fbd344396eb4f596cfc1c825585503107d748bd`, full job passed in #46403660386; merged to main as `d2f8dc8fdb340d4b5001a12deba7632cbcb2d97d` without waiting for main's post-merge workflow.
- PR #76 benchmark baseline: exact prior head `493afede65eccc7c315dc2626ef43106d1125281` had full CI #46403560337 success. It was reconciled with the current main tree; new head `b92c69b8386c3447b850331c67056d0b713fa0fa`, 2 commits ahead / 0 behind main, only three intended files. A fresh exact-head full verification is required before merge.
- PR #64 variable-aware partial credit: exact head `66b5ccfcd4c5897620859cddf35a06235b39af62`, targeted and full jobs passed in #46404092280; it is still stacked on the now-merged PR #61 and must be retargeted to main and rechecked for a focused diff before merge.
- PR #62 portable mastery merge full run #46404609105 was in progress. PR #63 mastery transfer UI full run #46404169208 was in progress; #63 remains stacked on #62.
- Current main: `d2f8dc8fdb340d4b5001a12deba7632cbcb2d97d`. Recent workflow snapshot: #46405147641 perf/benchmark-baseline-main/pull_request in_progress/pending; #46405078979 main/push in_progress/pending; #46405078838 main/push in_progress/pending; #46405059579 main/push completed/cancelled; #46405059557 main/push completed/cancelled; #46404945179 docs/parallel-pr-verification-cadence/pull_request in_progress/pending; #46404927030 docs/parallel-pr-verification-cadence/pull_request completed/cancelled; #46404609105 feat/portable-mastery-merge/pull_request in_progress/pending; #46404219334 conversation/continuous-improvement/pull_request completed/success; #46404169208 ux/mastery-transfer-dialog/pull_request completed/success.

### Branch cleanup

- Protected: `main`, `conversation/continuous-improvement`, `pending-aggregates-quiz-bee`, and all active PR head/base branches.
- Delete only after a PR is merged into the intended target and no active stack depends on the branch. The branch delete operation is unavailable in the connected GitHub toolset; safe candidates must be pruned through Git CLI/GitHub UI and confirmed absent afterward.


## Current PR stack reconciliation and archive PR cleanup — 2026-11-30

- Closed PR #50 without merging. Its purpose explicitly prohibited merging the archive branch; the durable `conversation/continuous-improvement` branch remains protected and continues to contain only `conversation.md`.
- PR #62 retargeted to main after PR #61 merged. Its branch was reconciled against main `d2f8dc8fdb340d4b5001a12deba7632cbcb2d97d`; new head `474f10fe27a65c13e627b0feb17f39d96c69758f`, 17 commits ahead / 0 behind, exactly four intended files. Targeted job passed; full run #46405382688 in progress.
- PR #64 retargeted to main after PR #61 merged. Reconciled its shared `test/unit_catalog_test.js` with main's constant-classification tests from PR #77, preserving both test blocks and adding the variable-classifier import. New head `0437263d3726fedb30607c1c09a3c44706167e7b`, 14 commits ahead / 0 behind, exactly three intended files. Targeted job passed; full run #46405410709 in progress.
- PR #63 remains stacked on PR #62. Its UI branch was reconciled onto the new PR #62 head `474f10fe27a65c13e627b0feb17f39d96c69758f`, preserving only app.js, index.html, and modal CSS. New head `20a9b57b4563bf7b2b027e9914e41ab76621adcf`, 5 commits ahead / 0 behind its base; targeted passed and full run #46405468000 queued.
- PR #76 benchmark branch was synced to current main after PR #61/#77 merges. New head `b92c69b8386c3447b850331c67056d0b713fa0fa`, 2 commits ahead / 0 behind main, exactly docs/performance-benchmarking.md, package.json, and scripts/benchmark_generation.js. Targeted skipped (docs/metadata and script addition); full run #46405147641 in progress.
- PR #78 parallel-verification policy documentation is ready for review; exact-head full run #46404945179 in progress.
- Main after PR #77 is `d2f8dc8fdb340d4b5001a12deba7632cbcb2d97d`; full audit #46405078979 and Pages build/test #46405078838 in progress. Their pending state does not block the above PR runs.
- PR #61 and #77 were merged as soon as their own exact-head full audits passed; main workflows were allowed to continue concurrently per the user's new rule.


## Verified merged-branch pruning inventory — 2026-11-30

The current open PR references are: #78 (`docs/parallel-pr-verification-cadence`), #76 (`perf/benchmark-baseline-main`), #64 (`feat/variable-aware-partial-credit`), #63 (base `feat/portable-mastery-merge`, head `ux/mastery-transfer-dialog`), and #62 (`feat/portable-mastery-merge`). PR #50 is closed and its archive branch is protected.

Branches that are confirmed heads of merged PRs and are not referenced as a head/base by any current open PR; safe to delete after final confirmation:

```text
docs/branch-hygiene
docs/continuous-improvement-protocol
docs/mandatory-conversation-log
docs/parallel-agent-collaboration
feat/constant-classification-main
fix/percentage-answer-partial-credit
fix/physical-domain-constraints
fix/pressure-vessel-preserve-us-scenarios
maintenance/node24-runtime-and-dark-theme
refactor/hvac-dryers-canonical-si
refactor/pressure-vessel-si-projection
refactor/pressure-vessel-si-systems
refactor/relation-system-units
refactor/shafting-fatigue-si
refactor/shafting-overhung-si
refactor/shafting-rigidity-strength-si
refactor/shafting-si-projection
refactor/shafting-torsional-vibration-si
refactor/topic-system-projection
test/physical-domain-generation-regression
```

Retain `main`, `conversation/continuous-improvement`, `pending-aggregates-quiz-bee`, and every active PR head/base branch. Do not delete unmerged/superseded-but-unmerged branches such as `feat/constant-parameter-classification`, `perf/reproducible-baseline-benchmarks`, `feat/alien-factor-exclusions`, or `refactor/shafting-canonical-si` under the user's current merged-branch-only cleanup rule.

Actual branch-ref deletion is not exposed by the connected GitHub tools. The list above is verified and ready for Git CLI/GitHub UI cleanup; no refs have been falsely reported as deleted.


## Additional green PR integrations under parallel cadence — 2026-11-30

- PR #76 benchmark baseline exact head `b92c69b8386c3447b850331c67056d0b713fa0fa` passed both full and targeted jobs in #46405147641. Its diff was exactly three intended files (benchmark documentation, package.json, benchmark script); mergeable/clean. Merged to main as `1e86edcc498bda833bee34968e6ba67a4144f7c1` while the prior main run was still running.
- PR #64 variable-aware partial credit exact head `0437263d3726fedb30607c1c09a3c44706167e7b` passed full and targeted jobs in #46405410709. Its reconciled diff was exactly problem_view.js, problem.css, and unit_catalog_test.js; the latter preserved PR #77's constant-classification tests. Merged to main as `9920bcf1ab8d5f47318b06157df14bbea1fb5ad7` while main runs continued.
- PR #63 mastery transfer UI exact head `20a9b57b4563bf7b2b027e9914e41ab76621adcf` passed full and targeted jobs in #46405468000. It remains stacked on PR #62 and cannot merge until #62 is integrated; its diff is exactly app.js, index.html, and styles/modals.css.
- PR #62 portable mastery merge exact head `474f10fe27a65c13e627b0feb17f39d96c69758f`: targeted passed, full audit #46405382688 still running. Diff remains four intended files. It was not merged.
- PR #78 cadence docs sync head `2b69a5451a18fcda0b42ce9274c424b95a80f005`: targeted passed, full audit #46405828223 still running. Its previous pre-sync head had a green full run, but only the current head will qualify for merge.
- Current main: `9920bcf1ab8d5f47318b06157df14bbea1fb5ad7`. After #76, the main full/build workflows #46406088702/#46406088722 were in progress; after #64, new main runs #46406167555/#46406167569 were pending/in progress. They do not gate the PR merges.


## Portable mastery and transfer UI integrated — 2026-11-30

- PR #62 portable mastery snapshots: exact head `474f10fe27a65c13e627b0feb17f39d96c69758f`, targeted and full jobs passed in #46405382688. Mergeable/clean; diff exactly four files. Merged to main as `095123881a945a18ce5323f9602f726f86d4f381`.
- PR #63 mastery transfer UI: exact head `20a9b57b4563bf7b2b027e9914e41ab76621adcf`, targeted and full jobs passed in #46405468000. Retargeted to main after #62 merged; verified diff exactly app.js, index.html, styles/modals.css; mergeable true. Merged to main as `39e3734c551613397c0d88ff1c1a8703c70a3d71`.
- These merges were performed without waiting for main's previous full workflows, following the user's new cadence.
- Current main: `39e3734c551613397c0d88ff1c1a8703c70a3d71`. Latest workflows: #46406424999 main/push queued/pending; #46406424933 main/push queued/pending; #46406361649 main/push completed/cancelled; #46406361571 main/push completed/cancelled; #46406167569 main/push completed/cancelled; #46406167555 main/push completed/cancelled; #46406088722 main/push completed/cancelled; #46406088702 main/push completed/cancelled; #46405828223 docs/parallel-pr-verification-cadence/pull_request in_progress/pending; #46405468000 ux/mastery-transfer-dialog/pull_request completed/success.
- The only open PR currently expected is #78, documentation of the new cadence; its exact-head full audit #46405828223 was still in progress at last inspection.


## PR queue drained; cadence policy merged — 2026-11-30

- PR #78 exact head `2b69a5451a18fcda0b42ce9274c424b95a80f005` passed both full and targeted jobs in #46405828223. It was mergeable/clean and merged to main as `bbeb08450cb257d2ea568b2509dcab6daf95a8c3`.
- The new per-PR verification / non-blocking main-run cadence is now on main in `docs/development.md`, `docs/continuous-improvement-protocol.md`, and `docs/ai-collaboration.md`.
- Open PR queue is empty. Main is `bbeb08450cb257d2ea568b2509dcab6daf95a8c3`. Its final full audit and Pages build/test workflows #46406545519 and #46406545444 were pending immediately after the final merge; with the queue drained, allow both to complete and verify the full audit green.
- All currently merged PRs are closed. PR #50 was closed explicitly without merging because the conversation archive is protected. Twenty merged source branch refs are safe to prune (inventory recorded above), but the connected GitHub action set does not expose a delete-ref operation; no branch was falsely reported as deleted.


## README documentation index alignment — 2026-11-30

- Post-merge audit found two newly added engineering guides were missing from the README documentation index: `docs/constant-classification.md` (PR #77) and `docs/performance-benchmarking.md` (PR #76).
- Created PR #79, branch `docs/index-new-engineering-guides`, exact head `ed46a625692d807539f5bb9a88a18385871b36fb`, adding both links to the README table. It is documentation-only; ready for review and awaiting exact-head full verification.


## Main full audit result before README-index PR — 2026-11-30

- Main commit `bbeb08450cb257d2ea568b2509dcab6daf95a8c3` completed full repository verification successfully in workflow #46406545444.
- The test phase reported 753 passed, 0 failed (186.63 s). Duplicate scan analyzed 323 files / 37,178 lines and reported 46 clones (498 duplicated lines, 1.34%); it exited successfully under the configured threshold. Dead-code audit completed successfully as part of the green job.
- Main Pages build workflow #46406545519 was still running `npm test` at last inspection.
- PR #79 README index exact head `ed46a625692d807539f5bb9a88a18385871b36fb` full verification #46406724912 was still running; merge only after it reaches terminal success.


## README index merged; final main verification queued — 2026-11-30

- PR #79 exact head `ed46a625692d807539f5bb9a88a18385871b36fb` passed full verification in #46406724912 (753 passed, 0 failed; duplicate scan within threshold; audit job success). The diff was exactly README.md (+2 documentation links), mergeable/clean, and merged to main as `91fdcc48110501a76f20572ed9ae84065c1d5445`.
- The previous main full audit #46406545444 passed: 753 passed, 0 failed; 46 clones / 1.34% duplicated lines under the configured threshold; dead-code audit job green. The Pages build/test #46406545519 passed 753/0 and deployment succeeded.
- No open PRs remain. Current main is `91fdcc48110501a76f20572ed9ae84065c1d5445`. Final post-PR79 main full audit and Pages build/test are queued as #46407495439 and #46407495417; allow both to reach terminal status now that the queue is drained.
- README now indexes both `docs/constant-classification.md` and `docs/performance-benchmarking.md`.

### Final safe branch-pruning list

No open PR or stacked dependency references these merged PR head branches. They can be deleted after final confirmation:

```text
docs/branch-hygiene
docs/continuous-improvement-protocol
docs/index-new-engineering-guides
docs/mandatory-conversation-log
docs/parallel-agent-collaboration
docs/parallel-pr-verification-cadence
feat/constant-classification-main
feat/portable-mastery-merge
feat/variable-aware-partial-credit
fix/percentage-answer-partial-credit
fix/physical-domain-constraints
fix/pressure-vessel-preserve-us-scenarios
maintenance/node24-runtime-and-dark-theme
perf/benchmark-baseline-main
refactor/hvac-dryers-canonical-si
refactor/pressure-vessel-si-projection
refactor/pressure-vessel-si-systems
refactor/relation-system-units
refactor/shafting-fatigue-si
refactor/shafting-overhung-si
refactor/shafting-rigidity-strength-si
refactor/shafting-si-projection
refactor/shafting-torsional-vibration-si
refactor/topic-system-projection
test/physical-domain-generation-regression
ux/mastery-transfer-dialog
```

Retain `main`, `conversation/continuous-improvement`, and `pending-aggregates-quiz-bee`. Keep the unmerged/unproven branches `feat/alien-factor-exclusions`, `feat/constant-parameter-classification`, `perf/reproducible-baseline-benchmarks`, and `refactor/shafting-canonical-si` for now. The connected GitHub toolset has no branch-ref deletion action; actual pruning still requires Git CLI or GitHub UI. No branch deletion has been claimed.


## Final main full audit after all PRs — 2026-11-30

- Final integrated main commit `91fdcc48110501a76f20572ed9ae84065c1d5445` full repository audit #46407495417 completed successfully.
- Test phase: 753 passed, 0 failed (212.36 s). Duplicate scan: 46 clones, within threshold. Dead-code audit ran successfully; registry generation reported 60 topics and 56 MCQ sets.
- The separate Pages build workflow #46407495439 was still running its `npm test` step at last inspection; full audit is already green. Wait for deployment workflow terminal status as final site-delivery confirmation.
- No open PRs remain. All intended changes are on main; only remote branch pruning remains as manual GitHub UI/CLI action because connected tools do not expose ref deletion.


## Final deployment confirmation — 2026-11-30

- Pages workflow #46407495439 completed successfully after the build job's `npm test` succeeded (753 passed, 0 failed); deploy job also succeeded.
- Final main commit `91fdcc48110501a76f20572ed9ae84065c1d5445` is verified: full audit #46407495417 success; Pages build/deploy #46407495439 success. The PR queue is empty.
- Remaining cleanup is strictly branch refs. Safe 26-branch deletion inventory is recorded above. Do not delete PR records or protected archive/handout branches.


## Session continuation — corrected priority and retained-branch audit (2026-11-30)

### User's corrected work order

The user's intended priority is **1 → 2 → 5 → 4 → 3**, with staggered/parallel work allowed:

1. Finish remaining unmerged or unproven engineering branches/PRs.
2. Complete integration, audits, and documentation alignment.
5. Develop the unified study experience design (MCQ + generated problems + equation-selection-only mode).
4. Optimize whole-app performance across startup, loading, interaction, rendering, generation, and mobile behavior.
3. Process quiz-bee handouts only during otherwise idle time while every higher-priority branch/PR test (targeted or full) is pending. Immediately return to higher-priority work when any such verification needs attention.

Quiz-bee material is not a concurrent workstream while active branch verification is underway; it is opportunistic waiting-time work only.

### Current repository state

- Main HEAD at inspection: `91fdcc48110501a76f20572ed9ae84065c1d5445`.
- Open PRs: zero (`GET /pulls?state=open` returned an empty list).
- Final integrated main full audit: workflow #46407495417 succeeded, 753 passed / 0 failed; duplicate scan 46 clones / 1.34%; dead-code audit succeeded.
- Final Pages build/deploy: workflow #46407495439 succeeded.
- README, Development Workflow, Engineering Philosophy, Architecture, Performance Benchmarking, AI Collaboration, Multiple-Choice Review, Mastery, and Topic Authoring were re-read for this continuation.

### Retained branch audit

Four retained branches were listed as unmerged/unproven. Inspection shows they are stale or superseded rather than four outstanding implementation tasks:

- `feat/alien-factor-exclusions`: compare against current main reports 0 commits ahead / 69 behind and no changed files. Its head is an ancestor of main. No unique work remains.
- `feat/constant-parameter-classification`: PR #66 was explicitly closed unmerged because its stacked ancestry depended on unfinished torsional-vibration work; its body says it is superseded by clean main-based PR #77. The old exact head `24e9e1802f61da462f8851d0ce1fb4d1fc6ce0d0` had full workflow #46393202812 success (targeted skipped on that run; earlier workflow #46392727883 also succeeded). PR #77's clean implementation was merged and included in the final main verification. Do not merge the old stacked branch.
- `perf/reproducible-baseline-benchmarks`: PR #65 was explicitly closed unmerged and says it is superseded by clean main-based PR #76 because the old branch included unrelated unfinished torsional-vibration ancestry. Its exact head `4b1a6463bf77d8d8dead50158b5c3e6ac49da7cd` had workflow #46402573208 with both targeted and full jobs successful. The benchmark docs/script/package change was ported to PR #76 and merged as commit `1e86edcc498bda833bee34968e6ba67a4144f7c1`; do not merge the old branch.
- `refactor/shafting-canonical-si`: compare against main shows only two old commits ahead, with changes limited to the ASME shafting system file and contract test. The ASME `system.js` content is byte-for-byte identical to main. Its old contract test is a subset of the expanded current main test (main has additional pressure-vessel checks). Thus the implementation and stronger test coverage are already present on main; the old branch has no unique deliverable. Its head `f3724ddb8d31ca32ec8344e4a7a7857f77bead94` has no associated workflow runs, but no unique code remains to validate.

No retained branch should be merged or revived merely to make its PR status green. These four are classified as superseded/ancestral; actual branch deletion is still not available through the connected GitHub action set and is not being claimed.

### Unified study experience — initial architectural observation

The current app has two top-level modes, `problems` and `mcq`, selected through `app.js` / `index.html`. They have separate views, session flows, and evidence engines. Generated problems use the equation graph and formula mastery; MCQ uses independent question banks and question/set mastery. Current docs explicitly require that these mastery systems remain separate.

A cohesive student experience should therefore unify **session orchestration and learner choice**, not collapse the domain models or merge incompatible mastery evidence. Candidate activity types:
- MCQ recall/application from curated or imported banks;
- multi-step generated numerical problems;
- multi-step equation-selection exercises that reuse the generated problem graph/step sequence but ask the learner to identify the applicable relation, without requiring numerical solving.

A future design should support a quick mixed-session preset and an optional detailed setup, preserve direct access to each mode, and let the learner control activity mix, subject/topic/set scope, length, difficulty/mastery targeting, and pacing. The precise mapping between MCQ bank content and the generated topic taxonomy remains to be assessed; do not invent semantic links from bank folder names.

### Current next steps

1. Complete the cross-system architecture proposal for unified sessions and equation-selection mode, respecting the existing mastery separation.
2. Audit the current performance baseline and profile actual bottlenecks before implementing optimization.
3. Keep quiz-bee processing strictly opportunistic during waits for targeted/full verification on higher-priority work.
4. Before any code commit, re-read README, Engineering Philosophy, Development Workflow, and every affected subsystem guide. Documentation-only commits require no tests; code changes retain targeted and final full-verification requirements.


## Mandatory user-instruction continuity rule (2026-11-30)

### User direction

The user explicitly reiterated that `conversation.md` on the conversation archive branch must not be forgotten. They also established a general rule: whenever they give instructions (including corrections, priority changes, exceptions, authorizations, clarifications, or repeated reminders), capture them in the relevant durable project locations so they do not have to repeat themselves.

### Canonical rule now established

- Every user instruction that affects project work is durable project input, not disposable chat context.
- During the same session, record it in this `conversation.md` archive.
- Update the relevant canonical documentation on an appropriate engineering/documentation branch. Use the narrowest authoritative guide and cross-link rather than duplicating the entire rule everywhere.
- Propagate applicable requirements to every affected active branch/PR through its task brief, handoff, or PR description/comment. Respect branch ownership; do not silently modify another agent's implementation branch.
- Record which docs/workstreams were updated and which remain pending. A rule is not institutionalized merely because it was acknowledged in chat or written in one location.
- Repetition means the previous documentation or propagation process failed; repair that failure rather than merely acknowledging the reminder.
- Documentation-only changes require no tests. Executable-code changes retain normal targeted and final verification requirements.
- If an instruction genuinely conflicts with an established invariant or current authoritative documentation, investigate history and implementation first. Ask only if a real product/architecture decision remains unresolved.

### Branch-name clarification

The repository's actual existing archive branch is `conversation/continuous-improvement` (singular), confirmed in the GitHub branch list. The user's message used `conversations/continuous-improvement` (plural); no branch with that plural name exists. Continue using the existing singular archive branch unless the user explicitly requests a branch rename/new archive.

### Documentation propagation started

A documentation-only branch `docs/instruction-continuity-rule` was created from current `main`. The rule was added to:
- `README.md`
- `docs/development.md`
- `docs/continuous-improvement-protocol.md` (canonical operational procedure)
- `docs/ai-collaboration.md`
- `docs/engineering-philosophy.md`

Commits were made sequentially per file; latest documentation branch commit: `ebcd21765b147770fd9a9780ea9b2c9f15762282`. No tests are required because these changes are documentation-only. The documentation branch still needs a final read-back/diff audit and PR creation. Active implementation branches must receive the applicable instruction through explicit task handoffs/PR notes before further parallel implementation; do not overwrite branch owners' work.

### Other active project priorities remain unchanged

The user's corrected work order is 1 → 2 → 5 → 4 → 3, with staggered/parallel execution:
1. Finish remaining unmerged/unproven engineering branches.
2. Integration, audits, and documentation alignment.
5. Unified study experience design (MCQ + generated numerical problems + equation-selection mode).
4. Whole-app performance optimization.
3. Quiz-bee material only during idle periods while all higher-priority branch/PR targeted or full verification is pending. Stop quiz-bee work whenever another higher-priority verification or engineering task needs attention.

The retained-branch audit already found four old branches superseded/ancestral rather than merge-ready; see the preceding session audit notes and verify current main/PR state before taking further action.

### Next actions

1. Re-read the five changed documents on `docs/instruction-continuity-rule`, inspect their diff against `main`, and create a documentation-only PR. No tests.
2. Check open implementation PRs/branches and propagate the new instruction rule to their owners via appropriate handoff/PR notes without editing their code branches.
3. Continue the unified study experience architecture work, then performance audit/optimization, maintaining the user's priority order.
4. Resume quiz-bee processing only during qualifying idle time.


### Follow-up: documentation PR opened

- Re-read all five changed documents on `docs/instruction-continuity-rule` after the edits. The new rule is present and the changes are documentation-only.
- Compared the branch with `main`: 5 commits ahead, 0 behind; five intended documentation files only.
- Opened documentation-only PR [#80](https://github.com/Afthen/bsme-reviewer/pull/80), head SHA `ebcd21765b147770fd9a9780ea9b2c9f15762282`. No tests were run or required.
- The user typed `conversations/continuous-improvement`; repository branch inventory confirms the canonical archive is singular: `conversation/continuous-improvement`. This existing branch was updated with the instruction record.
- Current open PR inventory was empty immediately before PR #80. Other existing engineering branches still require a fresh full inventory/comparison to determine which represent active unproven work. Do not claim propagation to all active branches until that inventory and handoff propagation are complete.


## New rule: documentation changes go directly to main (2026-11-30)

### User instruction

The user explicitly instructed: do not create a separate branch for documentation; put documentation changes directly on `main`.

### Required workflow from now on

- Documentation-only edits are committed directly to `main`, not to a dedicated documentation branch and not through a documentation-only PR.
- Continue updating this `conversation.md` on `conversation/continuous-improvement` during the same session for durable conversation history.
- If a user instruction affects active implementation branches/PRs, propagate it through explicit task handoffs or PR comments without silently overwriting another owner's implementation branch.
- Documentation-only changes require no tests. Mixed code/documentation changes still require appropriate code verification.
- This direct-to-main rule supersedes the earlier temporary workflow used to open PR #80. Do not repeat that workflow.

### Applied immediately

- Added/updated the direct-to-main instruction-continuity rule in `README.md`, `docs/development.md`, `docs/continuous-improvement-protocol.md`, `docs/ai-collaboration.md`, and `docs/engineering-philosophy.md`, directly on `main`.
- Main commits (sequential): `eb66284d67f78228d3918f311f9e02fa5a041c6f`, `ef2a97e55ead3a5c73b70875d304c0766fc21b10`, `c73c6dac474252b1c1e853f0ca9b85f28f1beae9`, `97f5a0a4dafbba82d44fa2eb5ea1278b18e13711`, `56504583eadfb342c59c7a60f35cd2ba1bbc0cf5`.
- PR #80 was opened under the now-superseded workflow. It must be closed without merging because its documentation content has been applied directly to main. Its separate documentation branch is not to be used for future documentation work.
- No tests were run or required for these documentation-only commits.

### Follow-up verification

Re-read the five updated files from `main` and confirm each contains the direct-to-main rule. Update this archive entry with the read-back result and close PR #80 without merging.


### Direct-to-main documentation rule: read-back complete

- Re-read all five canonical files from `main` after applying the rule; all five contain it.
- Clarified `docs/ai-collaboration.md` to resolve an apparent conflict: the integration lead's direct-to-main documentation edits are the explicit exception to the general prohibition on agents working directly on main. Parallel implementation agents remain isolated on their own branches and send doc corrections to the integration lead.
- Final read-back SHAs: README `5dc2c94bcc4b35626cbcda1e6ee57c913d0fe361`; development `18ff8d8e88862582165a6c540f65185da2a6f9af`; continuous-improvement protocol `f2fd848f273db35b8ea313a870382efef1286f03`; AI collaboration `36918a1fd86cc420df75bee52573f98dfbffd3db`; engineering philosophy `9391b0893b4a07fd4400817d5f6df680256b536e`.
- PR #80 is closed unmerged; its content was applied directly to main. Do not create a replacement documentation PR.
- No tests were run or needed because every change in this operation was documentation-only.


## Unified study experience — architecture findings (2026-11-30)

### User's requested direction

The user wants students to cohesively combine MCQ and generated numerical problem practice, with learner-controlled activity selection and quick setup. They also proposed a new multi-step mode where the student selects the correct equations to use without carrying out numerical calculations. Varied activity/lesson types should be available without forcing students into one fixed sequence.

### Verified current architecture

- The app currently has two top-level modes in `index.html` and `app.js`: `problems` and `mcq`.
- Generated numerical problems are built from topic equation graphs and use the formula mastery engine. The current problem session is serialized to localStorage and restored when the selected topics still include its topic.
- MCQ uses independent curated/imported question banks, an MCQ-specific session engine and study/exam phases, and separate MCQ mastery storage. The MCQ session currently lives in `src/ui/mcq_view.js`; it is not persisted as a resumable cross-mode session.
- The architecture and mastery docs explicitly require MCQ bank mastery to remain separate from generated-problem formula mastery. The combined experience must preserve this separation.
- MCQ bank manifests identify subject/category/set, but no verified general mapping exists between MCQ questions and generated topic/equation identities. Do not infer links from overlapping subject names or bank titles.
- Graph-solver steps expose `id`/`eqId`, `targetVar`, `nodes`, `parentIndices`, `derivation`, and equation data. Each step identifies the equation used to derive one unknown from the then-known variable set. This is a grounded basis for multi-step equation-selection exercises.
- The current benchmark protocol measures Node-side topic loading, problem generation, and derivation; it explicitly does not measure browser rendering or mobile frame pacing.

### Proposed architecture (not yet an approved implementation contract)

Use a **session coordinator with independent activity adapters**, rather than merging the existing MCQ and formula-mastery engines:

1. **MCQ activity adapter** — reuses the existing question-bank loader, MCQ study presentation, grading, timers, and MCQ mastery. Mixed sessions should initially use MCQ Study behavior (instant feedback); the standalone MCQ Exam flow remains available and separate because its full-sheet deferred grading/timer semantics do not naturally interleave with other activities.
2. **Numerical problem adapter** — reuses topic selection, generated problem instances, current multi-step numerical solver UI, and formula mastery.
3. **Equation-selection adapter** — uses the generated problem's scenario/givens and solution DAG. At each step it asks which relation can derive the requested target from the variables currently known. The learner selects an equation and does not enter a numerical answer. On success, the target becomes known for the next step. Candidate validation must be based on relation nodes, active SI/US variant, target variable, and known-variable preconditions—not just matching the solver's preferred equation ID. If multiple equations are legitimately applicable, accept all valid alternatives or phrase the task to avoid a false single-answer assumption. Derivation/explanation can be revealed after submission.
4. **Session coordinator** — owns activity sequencing, shared progress, session pacing, pause/resume, and configuration. It delegates content, rendering, grading, and evidence recording to adapters. Each activity retains its own domain model and mastery evidence.
5. **Quick setup** — one-tap presets (e.g. balanced mixed practice, weak-area practice, recall-focused, problem-solving-focused) plus an optional compact custom setup. Learners can enable/disable activity types, set mix/weights or counts, choose topic scope and MCQ set scope independently, and configure length/timing. Preserve direct launch into existing standalone modes.
6. **Progress display** — show total session completion while retaining per-activity score/mastery summaries; do not collapse unlike evidence into one misleading mastery percentage.
7. **Persistence** — a versioned session record should preserve the queue, current activity, progress, and resumable adapter state. Existing problem and MCQ persistence should be migrated carefully rather than silently discarded.

### Design risks / decisions to resolve before implementation

- Whether equation-selection success should contribute to the existing formula mastery posterior, or whether equation recognition and numerical execution need distinct evidence dimensions sharing canonical formula identity. Combining them naively could overstate numerical competence; making them entirely separate could duplicate too much mastery state.
- Whether a mixed-session user should choose a fixed ratio/count or let the scheduler adapt proportions using activity-specific weakness. A compact preset plus advanced custom control is the current recommendation.
- Whether equation-selection should allow selecting multiple valid equations where the graph permits equivalent routes, or restrict candidate generation to a single intended equation. The correctness engine should favor accepting all mathematically valid routes.
- Whether mixed sessions need Exam-style deferred grading. Recommended first scope: mixed sessions use immediate-feedback MCQ Study behavior; standalone MCQ Exam remains unchanged.

### Current priority

Continue the unified-study architecture design before the whole-app optimization work. Do not begin quiz-bee processing unless all higher-priority work is waiting on targeted/full verification, as the user specified.



## Performance audit — baseline instrumentation started (2026-11-30)

### Verified risks to measure

- MCQ manifest currently declares 56 banks / 1,855 questions.
- `selectBatch` calls `getQuestionRecord` and `getQuestionMastery` for each question; each of those reaches `readMcqMasteryStore()`, which reparses the complete flat JSON store. This is a strong algorithmic hot-path hypothesis for large selected banks.
- `getSetStats` and `getSetMastery` each load a full store snapshot, then call `getQuestionMastery` repeatedly, which reparses the store again for individual questions.
- Each MCQ attempt calls `appendMcqMasteryAttempt`, which writes the complete replica map, flattens all replica question/event records, then writes the complete flat projection. Event history per question is retained in replica shards; flattening orders events before projecting the most recent 10 attempts.
- `updateTopicMasteryTree` rebuilds the full topic tree, recomputes summaries, sorts, clears the container, and recreates visible DOM on mastery changes. The actual impact needs browser profiling.
- `DOMContentLoaded` awaits `listCustomManifests()` before initializing the app, even when the user starts in Problems mode. This may add startup latency; measure before changing.
- The generated topic equation manifest is empty in a source checkout until `npm run gen:registry` (also invoked by `npm test`); in that case the first mastery-sidebar open calls `loadEquationManifest()`, which loads all topics. The deployed Pages workflow runs `npm test` before publishing, so its build path generates the manifest. Distinguish local source-checkout behavior from deployed behavior.

### Benchmark work opened

- Created code branch `perf/app-hotspot-baselines` from main.
- Added `scripts/benchmark_app_hotspots.js` and `npm run bench:app` to measure all-bank MCQ loading, batch selection, set stats/mastery, replica flatten/append, all-topic loading, and mastery-tree build/summarize/sort. Synthetic mastery uses Node's in-memory fallback, not browser/user data.
- Added `.github/workflows/performance-baselines.yml` to run the existing generation/derivation baseline plus the new application baseline and upload JSON artifacts.
- Opened PR [#81](https://github.com/Afthen/bsme-reviewer/pull/81), head `d57d780a6c51db680de771235185992370b8af51`.
- Performance workflow run #46412162727 was observed in progress. Main full-verification run #46411562133 and Pages run #46411562124 were also pending at last inspection. PR #81's full verification must be explicitly triggered by a synchronize/ready-for-review event after the branch is finalized; do not treat the initial open event as the full gate.
- PR #81 description now includes the standing instruction-continuity and direct-to-main documentation rules.
- This branch changes only benchmark tooling and workflow, not app runtime behavior.

### Next steps

1. Wait for performance workflow #46412162727; inspect its JSON artifacts and fix any benchmark defects.
2. Run targeted tests for benchmark tooling if needed, then trigger and await the PR's exact-head full verification.
3. Use measured baseline to prioritize runtime optimizations. Do not treat static complexity findings as measured wins.
4. Continue whole-app audit across startup/network, generation/solver, MCQ selection/persistence, mastery calculations, DOM rendering, and mobile layout/animation.
5. Keep quiz-bee work paused unless all other higher-priority work is waiting on targeted/full verification.


### Baseline results and first measured optimization

- Performance workflow #46412162727 succeeded for the baseline script's initial run.
- A stabilized repeat on exact benchmark head `08a05cfe953e895f70e07fa037f6f9d47ccd765e`, run #46412372231, measured on Node v24.22.3 / Linux x64 / 4 CPUs / 56 banks / 1,855 questions:
  - `selectBatch(25)`: median 2,080.858 ms, p95 2,125.329 ms.
  - All-bank `getSetStats` + `getSetMastery`: median 2,142.630 ms, p95 2,155.872 ms.
  - Flatten all replica histories (6 events/question): median 7.780 ms, p95 11.619 ms.
  - Append one attempt + rebuild projection: median 17.861 ms, p95 30.019 ms.
  - Load all 59 topics / 962 equations: 84.275 ms.
  - Build/summarize/sort mastery tree: median 6.409 ms, p95 7.581 ms.
  - Existing generation benchmark on the same runner: generation median 1.01 ms / p95 4.431 ms; derivation median 0.164 ms / p95 0.479 ms.
- These Node timings are reproducible CPU baselines, not mobile/browser frame timings. The browser/mobile scenarios in `docs/performance-benchmarking.md` remain unmeasured.

### MCQ snapshot optimization PR

- Created `perf/mcq-mastery-snapshot`; PR [#82](https://github.com/Afthen/bsme-reviewer/pull/82).
- Implementation commit `674b9a1f899501e2ef4572d8b94c686dc91efd45` extracts a pure per-record mastery calculation, reads the flat store once per batch, adds `getSetsReviewSummary` to calculate all selected-bank stats/mastery from one snapshot, and updates the sidebar to use one combined read.
- Added regression assertions for bulk summaries, set stats, batch seen/mastery values, and unseen-question behavior.
- The first targeted run #46412750592 failed before executing tests because the CI changed-file mapper tried to run `test/mcq_test.js` as a standalone test file, but the canonical runner only executes it through `test/run_test.js`. This is a test-routing defect, not a failing assertion.
- Fixed the mapping in `.github/workflows/tests.yml` in commit `f54a1d5d793af0721b47a72caa3d27f122b13461`, mapping changes to `test/mcq_test.js` onto `test/run_test.js`. PR #82 exact-head workflow #46412889409 was observed in progress with full and targeted jobs; await terminal results.
- PR #81's exact-head full verification #46412381450 was still in progress at last inspection. Main verification #46411562133 succeeded; Pages deployment #46411562124 remained in progress.
- Do not merge PR #81 or #82 until their own exact-head full verification is green and the benchmark comparison has been completed.

### Next

1. Inspect PR #82 targeted/full results and fix any actual assertion failures through targeted iteration.
2. Obtain a post-change benchmark using identical runner and synthetic workload. If necessary, use a temporary isolated benchmark branch rather than coupling PR #81's instrumentation and PR #82's runtime change.
3. Continue whole-app audit: startup module loading, IndexedDB wait, topic inventory, storage/replica growth, DOM rendering, and mobile browser frame pacing.
4. Maintain user priority order; no quiz-bee work unless all other workstreams are waiting for verification.


### MCQ snapshot PR follow-up

- Exact-head targeted run #46412889409 confirmed the workflow mapping now selects `test/run_test.js` correctly and executed 422 tests; 421 passed, 1 failed.
- The sole failure was a newly authored expected value, not an implementation defect: one correct attempt produced mastery 0.5714, below the existing `phi(-1)` weak threshold (~0.618), so `weak: 1` is correct. The test expected 0.
- Corrected that expectation, added null/empty set regression assertions, and made the summary's `id` optional-safe. Commit: `3d0b86fd7a0ee733eecad5a90e7a62483a2c4e97`.
- PR #82 exact-head workflow #46413106686 is pending; prior full run #46412889409 is still in progress/canceling at last check. Await the latest head's targeted and full results.


### Baseline tooling integrated

- PR #81 was squash-merged successfully as main commit `31496e2f33179052b74e71154bb35f89dfcaeb4b`.
- Exact-head PR verification #46412381450: targeted and full jobs succeeded.
- Exact-head performance workflow #46412372231: succeeded; JSON artifacts uploaded.
- The benchmark tooling is now on `main`: `npm run bench:app`, `scripts/benchmark_app_hotspots.js`, and `.github/workflows/performance-baselines.yml`.
- Main push verification #46413377776 and Pages deployment #46413377781 were in progress immediately after merge; monitor them to terminal.
- PR #82 remains open on `perf/mcq-mastery-snapshot`; exact-head targeted job in #46413106686 succeeded; its full job remains in progress.


### Post-change benchmark results — MCQ snapshot optimization

- Exact-head performance workflow #46413776710 succeeded on `perf/mcq-mastery-snapshot`, head `cc4643d9441ffcbe5414ae1903b910fa067ed30f`, Node v24.22.3 / Linux x64 / 4 CPUs / 56 banks / 1,855 questions / 8 synthetic attempts per question.
- New path measurements:
  - `selectBatch(25)`: median 4.158 ms / p95 4.740 ms, versus pre-change 2,080.858 ms / 2,125.329 ms (~500× faster; ~99.8% reduction).
  - New all-bank one-snapshot summary: median 1.476 ms / p95 1.899 ms, versus pre-change per-bank stats+mastery 2,142.630 ms / 2,155.872 ms (~1,450× faster; ~99.93% reduction).
  - Legacy wrapper path after the per-record refactor but before using the combined UI summary: median 101.900 ms / p95 105.341 ms. Production sidebar and setup view now both use the combined snapshot path.
- The latest commit also updates `src/ui/mcq_view.js` setup summaries to use `getSetsReviewSummary(activeSets)`, so the measured one-snapshot path is the actual setup/sidebar path, not just a helper benchmark.
- `performance-baselines.yml` now runs on `perf/**` branches. This enables repeatable before/after measurement on future performance branches.
- Replica flatten/append timings varied upward in this run (16.631 ms / 34.962 ms median) versus the earlier baseline run (7.780 ms / 17.861 ms); this is not the target of this optimization and may reflect runner variance. Keep it on the follow-up profiling list rather than claiming a regression or improvement.
- Updated `docs/performance-benchmarking.md` directly on main in commit `5d1f459929d40de64cc6feef40fb3ae6b19a2ba6`; documentation-only, no tests run or required.

### Latest verification state

- PR #82 head: `cc4643d9441ffcbe5414ae1903b910fa067ed30f`.
- Post-change performance workflow #46413776710: success.
- Previous PR #82 head `3d0b86fd7a0ee733eecad5a90e7a62483a2c4e97`: targeted and full verification #46413106686 succeeded. The latest head adds the setup-view snapshot use and benchmark updates, so its own targeted and full run must still be verified.
- Main push verification #46413377776 and Pages deployment #46413377781 were in progress after PR #81 merge; check to terminal state.


### Recheck of the reported negative bearing-span generation bug

- The current main branch already contains the fix in merged PR #71 (`fix(core): enforce physical domains in generated engineering problems`).
- The shaft rigidity/deflection schema declares strictly positive domains for `L`, `a`, and `b`; the span relation and topic-level constraints enforce `a < L` and `b < L`.
- `generateProblem` validates the physical state and topic constraints after unit representation sampling, after givens are snapped, and after solution-state recomputation. Each generated solution step also validates its physical domain and relation constraints.
- `test/physical_constraints_test.js` contains explicit regression coverage for the reported `L = 600 mm`, `b = 239.747 cm` impossible configuration and verifies that generation rejects impossible bearing geometry before exposing a negative span.
- The current `createShaftRigidityDeflectionSystem` baseline itself uses `L=600 mm`, `a=360 mm`, `b=240 mm`; the invalid value is not generated by this current deterministic source scenario.
- Current main full audit #46413377776 passed after PR #81 merge. Therefore this urgent issue is already addressed in main's implementation and test suite. If it reproduces on the deployed site again, first verify the deployed commit and exact topic/units; do not reimplement a duplicate constraint patch without a new reproduction.

### Latest PR #82 status

- Added the MCQ setup view to the shared snapshot path and expanded the benchmark to compare wrapper versus snapshot summaries.
- Merged current main into `perf/mcq-mastery-snapshot` in merge commit `914c4d0f5fb847be9a20a71648aa4e530dfd6be8`; compare now shows 5 commits ahead / 0 behind, with only the intended seven changed files.
- Latest post-change performance workflow #46414051496 succeeded on exact merge head:
  - `selectBatch(25)`: median 3.451 ms / p95 4.579 ms.
  - Legacy per-set stats/mastery wrappers: median 117.238 ms / p95 123.152 ms.
  - Combined snapshot summary used by both setup/sidebar: median 1.631 ms / p95 1.940 ms.
  - Replica flatten/append: median 21.818 / 32.502 ms; still a separate follow-up.
- Latest exact-head PR test workflow #46414060389: targeted passed; full suite still in progress at last check.


### Recursive planning, zero-idle execution, and user task board

- New user requirement: treat BSME Reviewer as a very long-horizon project and use recursive/fractal planning. Maintain portfolio → workstream → milestone → task → micro-task decomposition, with dependencies, measurable exit criteria, risks/decisions, status, and a ready next action. Re-plan at meaningful milestones and after new instructions.
- New user requirement: always plan parallel/staggered work to avoid idle time. While any targeted/full test or PR verification runs, advance independent audits, planning, documentation, benchmark analysis, or non-conflicting branch work. Never violate dependency order or create conflicting edits.
- Created `TASKS.md` on this archive branch as the user-facing task inbox and shared status board. It includes status definitions, a starter backlog reflecting existing priorities, completion evidence, and the execution rules. Users can add/reprioritize tasks there without interrupting active work.
- Task-board handoff signal: user should commit task-board edits with exact subject `QUEUE: SYNC`. At the next available work-cycle boundary, re-read the latest board and incorporate the changes. Also inspect the board at the start of every resumed session.
- Important capability limit documented in the board: a GitHub commit cannot wake this chat agent or cause continuous background polling. The signal is actionable when the next conversation/work cycle is active; do not promise instant between-turn execution.
- Canonical rules added directly to `main` (documentation-only; no tests run/required):
  - `docs/development.md` commit `2da329e77537ecf22bcb58aaa14febf194385c7c`.
  - `docs/ai-collaboration.md` commit `b50987846524764c45708dfb6e9dcb77319c8393`.
  - `README.md` task-board pointer commit `586c80390d0100c71aa85d936dc0a9e6c5b8b0e4`.
- Re-read all three canonical docs and the task board after writing; recursive planning, zero-idle parallelization, task statuses, and queue signal are present.
- PR #82 was squash-merged as `359f282ba4faa851f7314dcff9760a22e61b23d9`; exact PR-head targeted and full tests passed, and exact-head performance workflow passed. Post-merge main tests #46415407912 and Pages deployment #46415409219 were still in progress at last check.
- Existing priority rule retained: complete the other outstanding branches in user order 1, 2, 5, 4, 3; quiz-bee content is permitted only as genuine idle-time work while all other active branches/PRs are waiting for verification.


### Priority-ordered branch audit refresh

- Re-read the exact priority sequence from the prior continuation record: **1 → 2 → 5 → 4 → 3** = (1) outstanding branch audit, (2) integration/full audit/docs alignment, (5) unified study-mode architecture, (4) whole-app performance, (3) quiz-bee material only during verification waits.
- Current open PR inventory: zero.
- Re-compared the four retained unmerged/unproven refs against current main:
  - `feat/alien-factor-exclusions`: 0 commits ahead / 81 behind; no unique diff.
  - `feat/constant-parameter-classification`: 21 ahead / 103 behind, but the constants registry and classification document blobs are already identical on main. Remaining diff is stale generator/schema/test ancestry, not a clean unique feature to merge; main's current generator/test coverage has moved on. Do not merge this divergent branch.
  - `perf/reproducible-baseline-benchmarks`: 6 ahead / 73 behind; generation benchmark script is already byte-identical on main, while benchmark docs/package additions were superseded by the integrated app benchmark and performance docs. Do not merge.
  - `refactor/shafting-canonical-si`: 2 ahead / 152 behind; ASME shafting system implementation is byte-identical on main, and the branch contract-test file is an older subset of main's more extensive contract tests. Do not merge.
- No outstanding unique implementation remains in those four refs. This completes priority 1's retained-branch audit without reviving stale branches. Actual branch-ref deletion remains unavailable through the connected GitHub actions and must not be faked.
- Updated `TASKS.md` to reflect the exact priority sequence and branch audit findings; moved CI-001 to DONE and CI-002 integration verification to IN PROGRESS. Task board commit: `b4c89abf92418a91c6477dcbf81b5e1e63c3a3c4`.
- Next: complete priority 2 by waiting for main post-merge CI/deploy to terminal state and auditing docs/source alignment; then move to priority 5 study-mode architecture. Quiz-bee remains paused except for eligible verification waits.


### Unified study-mode source audit and preliminary design

- Re-read `README.md`, `docs/architecture.md`, `docs/multiple-choice.md`, `docs/mastery.md`, `docs/development.md`, and the relevant app/UI/core modules before design work.
- Current UI is a top-level Problems/MCQ switch in `index.html` and `app.js`; these are separate views, not a unified study-session scheduler.
- Current generated problem engine already provides a multi-step equation DAG (`solveDAG`, `pruneSolutionPath`) with canonical equation IDs, input variables, target variables, and dependency ancestry. It chooses one deterministic path today.
- The topic equation inventory includes both solver-capable and derivation-only equations. Equation-selection design must explicitly define eligible equation kinds and must not hardcode a fixed answer sequence.
- Existing problem persistence stores one current problem in localStorage (`src/core/problem_session.js`). MCQ batch phase, item list, and answer state live in module memory. A cross-mode session needs a versioned orchestrator record and resume rules without destabilizing either existing subsystem.
- Formula mastery and MCQ mastery have separate evidence/scoring APIs. The existing mastery export/import includes both domains, but this does not imply that their scores are interchangeable. Preliminary recommendation: unify the session/activity UX and session-level reporting while retaining separate mastery ledgers.
- Preliminary setup design: reuse selected topic leaves and MCQ banks; quick-start presets (problem focus, MCQ focus, balanced mixed, equation selection) plus progressive disclosure for counts, ratios/order, timers, and adaptive sequencing. Student choices remain authoritative; adaptive scheduling should be opt-in.
- Equation-selection validation should likely accept any dependency-correct path that reaches the requested target, while rejecting irrelevant/redundant equations. This needs a graph-validation design beyond the current solver's single chosen path.
- Added these findings and a recursive workstream breakdown to `TASKS.md` on the archive branch. No implementation changes made; no user decisions requested yet.
- Priority 2 remains in verification: main post-merge full run #46415407912 and Pages deployment #46415409219 were still in progress at last check. While they run, source/design analysis is being advanced without changing runtime code.


### Authoritative protocol update

- Added the recursive/fractal planning, zero-idle parallel execution, task-board lifecycle, session-start board inspection, and `QUEUE: SYNC` signal to `docs/continuous-improvement-protocol.md` directly on main (commit `18d92da90dd799bc7dc916b68bb2b6482afcdea0`).
- Re-read the protocol, development guide, AI collaboration guide, README, and task board after the edit. The rules and task-board pointer are present and consistent. Documentation-only; no tests run or required.


### Priority 2 complete — post-merge verification green

- Main full verification run #46415407912 completed successfully on merge commit `359f282ba4faa851f7314dcff9760a22e61b23d9`.
- Canonical test result: **753 passed, 0 failed** in 318.97 seconds.
- Duplicate-code scan and dead-code audit completed successfully; the workflow concluded green.
- GitHub Pages deployment run #46415409219 also completed successfully.
- Updated `TASKS.md`: CI-002 moved to DONE; CI-003 unified study experience architecture moved to IN PROGRESS; CI-004 whole-app performance is next after the study-mode design/decision exit criteria; CI-005 quiz-bee remains deferred to eligible idle windows only.
- Priority 1 and 2 are now complete. Continue priority 5 design work; do not start whole-app optimization ahead of it.


### Study-mode design refinement

- Refined `TASKS.md` with a proposed equation-selection validation contract and session persistence model.
- Validation is graph-based, not answer-list-based: begin with problem givens; each selected equation must be unique, applicable (exactly one unknown), algebraically isolatable, and contribute to requested target(s); accept alternate valid dependency paths; reject wrong order, duplicates, irrelevant/redundant equations, cycles, and unreachable targets. No numeric solving is presented to the learner.
- Initial candidate equations should come from the active topic/instantiation's solver-capable relations. Derivation-only equations need an explicit eligibility policy rather than being mixed in accidentally.
- Proposed session state separates a versioned plan from resumable activity state and a materialized activity queue. Preserve current problem persistence and IndexedDB custom MCQ banks; persist MCQ question IDs/answers rather than duplicating bank payloads.
- Session summaries can report completion/accuracy per activity while keeping formula and MCQ mastery measures separate. Equation-selection evidence must not silently count as full numerical problem-solving mastery.
- This remains design/planning only. No executable changes, no tests needed.


### Study UX decision preparation

- Added remaining design decisions to `TASKS.md`: mixed-session interleaving granularity (per MCQ question vs short blocks), ordered vs unordered equation selection, immediate vs end-of-chain feedback, separate recognition evidence vs fractional formula mastery, and optional lesson/session recipes.
- Current recommendations: short configurable MCQ blocks as the low-disruption default with per-question interleaving available; ordered tap-to-add equation selection with simple mobile reorder controls; immediate applicability feedback but defer full answer reveal; separate recognition evidence initially; optional editable presets such as Balanced Mix, Problem Focus, MCQ Focus, Equation Selection, and Recall → Equation Choice → Numerical Application.
- These are proposed defaults, not user-approved product decisions. Keep design analysis moving before asking a grouped set of genuinely blocking questions.


### MCQ adapter boundary inspection

- Read the MCQ state machine and confirmed `src/ui/mcq_view.js` owns `setup → active → summary`, full batch items, answers, timer, pause, and navigation.
- Existing `startNewMcqBatch(customItems)` accepts supplied items, but `finishSession()` always enters the standalone summary view. A mixed-session orchestrator therefore needs a deliberate completion callback/event or activity adapter API; do not intercept DOM state.
- MCQ Study Mode already presents one item at a time inside a batch. Exam Mode is a whole-sheet workflow and should remain standalone initially, rather than being interrupted by a mixed scheduler.
- This supports short MCQ blocks as a low-risk first mixed activity boundary, with per-question interleaving left as a deliberate product choice.
- Added these constraints to the study-mode section of `TASKS.md`. No runtime changes made.


### Equation-selection reuse refinement

- Source inspection of `buildSingleGraphPath` confirms it already returns the terminal `goalVar`, but `generateProblem` currently does not expose it on the public problem object.
- The future exercise builder should expose the terminal target explicitly, keep the reference solution private for diagnostics/hints, and show only givens plus target to the learner. Do not infer the target from the last array element because solution order is an implementation detail.
- Initial equation-selection generation can use a no-fading policy so the entire selected chain is assessable, while the exercise itself reveals no numerical solution.
- The grader should use graph reachability from givens to the explicit target, not compare only with the single deterministic reference chain.
- Recorded this as a design requirement on `TASKS.md`; no code changes.


### Study-session UX flow

- Added a proposed quick-start UX flow to `TASKS.md`: current selected scopes → one-tap recipe → session length → start; optional Customize one tap deeper; shared progress header; scheduler-controlled transitions; per-type session summary; preserve direct Problems/MCQ modes and standalone MCQ Exam Mode.
- This additive approach reuses existing controls and avoids forcing all students into a mixed workflow. No implementation changes.


### Study-session verification plan prepared

- Added future test strategy to `TASKS.md`: graph validator alternate-path and invalid-sequence cases; scheduler counts/order/starvation/resume; versioned persistence and custom-bank deletion; MCQ adapter completion without summary trapping; standalone-mode regression; keyboard/touch/reduced-motion/mobile UI acceptance; and desktop/mobile performance profiling.
- No implementation or test execution started because the design's remaining product choices have not been approved. This keeps the next engineering micro-tasks ready once the blocking decisions are answered.


### Priority 5 design blocker prepared

- The unified session architecture, activity adapters, graph-based equation-selection validation, quick-start UX, persistence model, and test strategy have been specified on the task board.
- One product decision materially affects the mastery architecture and cannot be safely inferred: should equation-selection attempts count toward formula mastery, or be tracked in a separate recognition ledger?
- Recommendation: separate recognition evidence initially. It tests equation identification and sequencing, not numerical solving; combining them as full-strength formula mastery would conflate distinct skills. The separate recognition signal could still inform adaptive session selection or a future transparent weighted mastery projection.
- Alternatives and consequences:
  - **Separate ledger (recommended):** preserves the meaning of existing formula mastery; requires a new evidence stream and a distinct reporting label.
  - **Contribute to formula mastery:** simpler unified progression but risks overstating numerical problem-solving ability; requires a user-approved evidence weight and decay/learning policy.
  - **No persistent mastery:** use equation selection as session-only practice; simplest, but loses long-term recognition progress.
- CI-003 is marked BLOCKED on the task board pending this decision. Other active PRs are zero, main verification/deployment are green, and the other retained branches are superseded; no independent higher-priority implementation can proceed while respecting the agreed order. CI-004 performance and CI-005 quiz-bee remain behind this design milestone.


## User operating-rule update — continuous work, archive routing, and question commits (2026-11-30)

### User direction

- The user selected **option B** for equation-selection mastery: equation-selection outcomes should contribute a weighted amount to existing formula mastery, rather than remain only a separate recognition ledger.
- The user established that ongoing progress and substantive messages should be routed into this `conversation.md` archive. The task board remains the home for queued tasks, statuses, and all blocking questions. Chat should not become the durable project log.
- Do not voluntarily stop an active work cycle while actionable work remains. If one item is blocked, record the question on `TASKS.md` and continue independent work. If all safe work is genuinely blocked, preserve the exact question and wait for the next user interaction. Technical limitation: a GitHub commit cannot wake this chat agent or cause autonomous work between active turns.
- Every blocking-question commit must use the standardized subject:
  `QUESTION: <TASK-ID> — <short decision>`
  The task ID must match the entry under **Blocked** in `TASKS.md`. Keep `QUEUE: SYNC` reserved for user-authored task-board refreshes.

### Equation-selection mastery decision and remaining blocker

- Decision made: **weighted contribution to formula mastery (B)**.
- The existing formula mastery engine uses complexity-derived Beta evidence, discounted by a material-work exposure clock. A full direct attempt advances work by a complexity/material-normalized amount; successes/failures add one evidence unit, while partial-credit failures add 0.5 failure evidence. This means a weighted equation-selection contribution must define both evidence mass and its practice-work cost; changing only the evidence weight would produce unintended retention behavior.
- Recommended policy to evaluate: a transparent fractional evidence weight (candidate 0.5, not approved yet) for both success/failure evidence and associated material-work exposure. Preserve activity-type attribution in the event/audit model so equation recognition remains distinguishable from numerical solving even though it contributes to the same canonical formula mastery posterior.
- Remaining user decision: approve the weight and whether exposure scales proportionally, or specify another policy. The question is recorded under **Blocked** in `TASKS.md`.
- Task-board update commit: `2b2a34be5770e41b0ae04d872e84afd067d3856e`.
- Standardized question commit subject used: `QUESTION: CI-003 — Equation-selection mastery weight`.

### Documentation and continuity propagation

- `TASKS.md` now records option B, the remaining weighted-evidence/exposure decision, and the required blocking-question commit convention.
- The task board now explicitly states that substantive progress reports, findings, decisions, handoffs, and engineering-session messages belong in this archive. Chat updates should be concise pointers or material decisions.
- The canonical protocol on `main` must be updated to reflect the same operating rules; documentation-only changes require no tests.

## Consolidated CI-003 design audit and operating-rule updates (2026-11-30)

### User decision and resolved product defaults

- The user selected **B: equation-selection contributes weighted evidence to formula mastery**. MCQ mastery remains a separate evidence domain; do not blend its percentage with formula mastery.
- Fixed recipes/user sequences are the default; adaptive ordering is opt-in and bounded by user-selected counts/weights. Mixed sessions use short MCQ blocks first (candidate default 5), ordered equation selection, and one Problem activity at a time.
- Selected topic leaves and MCQ banks are the default scope. Study plans snapshot their scopes; changing global selections later cannot mutate an existing session.
- Quick setup: selected scope → one-tap recipe → recipe rounds → Start. Recipe rounds are a more honest initial length unit than estimated minutes across very different activities.
- Candidate editable recipes: Balanced Mix (Problem → Equation Selection → MCQ block), Recall → Choose → Apply (MCQ block → Equation Selection → Problem), and Problem/MCQ/Equation Selection focus. Presets are optional and editable.
- Equation selection uses ordered tap-to-add/remove and simple reorder controls, immediate applicability feedback, and no numeric solving. Accept any valid dependency-correct alternate path; reject irrelevant/redundant equations.

### Existing mastery engine and weighted evidence

- Formula mastery is a complexity-derived Beta posterior with lazy exponential discounting against a cumulative material-work clock. A direct attempt adds one success/failure evidence unit and advances work by `complexity / (materialMass * meanComplexity)` for the active pool.
- Existing partial-credit failures add 0.5 failure evidence but still advance full work exposure. `recordRelatedEvidence` accepts fractional evidence but deliberately does not advance the work clock, so it is not a correct standalone API for learner equation-selection attempts.
- Recommended starting policy remains **0.5 evidence + 0.5 material-work exposure** for equation-selection. This matches the existing partial-credit fraction and treats recognition as half-strength learning and half-strength practice work. It is not approved yet; the only remaining user blocker is approval of this fraction/exposure pairing or another value.
- Add a named equation-selection attempt API; direct problem attempts retain weight 1. Store source attribution on canonical formula records. Keep MCQ evidence in its independent store.
- Formula replicas are per-device aggregate snapshots. For crash-safe Study resume, add optional processed-event IDs to per-formula/device records and check them before advancing the work clock. Preserve optional fields through v5 replica import/export and validate them. MCQ already stores event IDs; extend its append API to accept stable caller IDs and deduplicate retries.
- Event IDs must be device-scoped and include session, activity, submission attempt, and canonical formula/question identity. A correction/retry is a new attempt; a refresh replay of the same attempt reuses its ID. Session state is local-only.

### Equation-selection generation and validator

- `generateAutonomousProblem` returns `goalVar`, but `buildProblemOnce` omits it from the public generated-problem object. Expose the terminal target explicitly; never infer it from array order.
- The same mastery callback currently controls path depth and cognitive fading. Zero mastery requests a one-hop path, so the earlier suggestion to use zero mastery alone for a deep fully visible exercise was incorrect and has been removed. Add a named generation profile separating minimum/requested solution depth, fading policy, statement-goal presentation, and full-given visibility; preserve ordinary generation defaults.
- Normal statement generation lists all non-faded step targets and can hide constants when mastery is high. Equation-selection must show every required given/input and only the terminal target. Keep `options.mode` (SI/US/MIXED) separate from the exercise profile.
- Keep numeric system values and reference solution private to learner-facing UI. They may remain internal for diagnostics/ground-truth checks.
- Proposed pure validator: resolve active SI/US variants as `solveDAG` does; initialize known variables only from explicit visible givens; require exactly one unknown per selected relation; use AST `isolateVariable` without numeric evaluation; record producer/input dependencies; complete only when target(s) are known; reverse-walk from targets and reject selected relations outside the dependency closure. Any valid alternate path passes.
- Validator returns typed failures (unknown, duplicate, no-new-variable, multiple-unknowns, non-isolatable, incomplete, irrelevant) and has no DOM/mastery side effects. Test alternate routes, wrong order, duplicates, unknowns, non-isolatable relations, target already given, unreachable targets, irrelevant/redundant extras, SI/US variants, multiple targets, and independence from hidden numeric values.
- Evidence classification recommendation: wrong-order/non-applicable picks are rejected with immediate feedback and are not mastery events; incomplete/abandoned paths emit no formula evidence. Once the target is reached, equations in the reverse dependency closure receive success evidence; selected applicable-but-irrelevant extras receive failure evidence. Corrected submissions are new attempts.

### Study activity adapters, app shell, and persistence

- Add a third top-level Study mode while preserving standalone Problems and MCQ. The current app only persists `problems`/`mcq`; `loadAppMode` and `applyAppMode` need explicit Study handling. The current panels have fixed DOM IDs, so initially activate existing `#view-problem`/`#view-mcq` through adapters instead of requiring a renderer rewrite.
- Adapter lifecycle: `prepare`, `mount`, `snapshot`, `pause`, `resume`, `dispose`; callbacks `onProgress`, `onComplete`, `onSkip`. The orchestrator alone advances the queue. Results retain native per-type metrics; never blend incomparable scores.
- Problem view completion is all non-faded steps answered. Reveals currently count as failed/answered and must remain visible in result metrics. Skipping/abandoning must not penalize untouched steps. `app.js` currently persists the problem only in Problems mode; Study mode must also persist it and load the topic from the immutable plan, not current global selection. Generate Next must call the Study adapter in Study mode but keep existing standalone behavior.
- `getSelectedTopics()` changes the active formula mastery material pool from global topic selection. A running Study session must configure that pool from its snapshotted topics. Switching to standalone pauses Study and restores the global pool; resuming restores the plan pool. Global scope changes outside Study affect future sessions only.
- MCQ Study can start supplied blocks through `startNewMcqBatch(customItems)`, but completion always shows standalone summary and there is no callback. Add an explicit mixed-session completion hook; preserve standalone summary/retry and keep Exam standalone initially. MCQ question mastery is recorded immediately on answer selection, so restore must not replay it.
- Custom MCQ bank IDs are title slugs and same-ID imports overwrite IndexedDB content. Resume records need stable bank/question IDs, option-index projection, and source fingerprints; changed/deleted content triggers explicit recovery rather than silent substitution. Do not duplicate entire banks in the session.
- A dedicated versioned localStorage session envelope stores immutable plan/scope, materialized queue, cursor, current adapter snapshot, outcomes, status, and timestamps. Queue order is materialized once and authoritative after refresh. Problem activity links to existing problem-session storage; MCQ stores IDs/permutation/answer state; equation selection stores ordered IDs/validator state.
- Restore interrupted sessions paused with explicit Resume/End. Switching to standalone pauses/checkpoints; returning offers Resume/End. Starting another session while one is paused/active requires explicit replacement. Missing sources preserve the queue and offer skip/replace. Corrupt session data is never silently overwritten.
- Recipe rounds are the initial length unit (e.g. 1–4). Adaptive scheduling may reorder only the materialized tokens allowed by the user's recipe; quotas cannot change and starvation is prohibited. Skip/early-end preserves existing submitted evidence but creates none for untouched material.

### User task inbox and archive rules

- The user requested routine conversation archive condensation and clean inbox handling. Both are permanent rules: review the archive every resumed session; consolidate at ~10 substantive entries or 10,000 net new characters, whichever first (or sooner if repetition harms navigation); preserve decisions, blockers, unique findings, and exact verification evidence. Remove completed inbox lines and record them under Done; never silently drop partial tasks.
- The `## User task inbox` is currently empty. Rules were propagated to `TASKS.md` and canonical `docs/continuous-improvement-protocol.md`.

### Relevant commits

- Task-board commits: `2b2a34be5770e41b0ae04d872e84afd067d3856e`, `c03003ed0a4e251da30bfe329194cb241931d9fe`, `de1befe89bce0ec2a3b2c70260c604b505efaa4c3`, `4d087c39192c3518558c47f75cc8b1a32d9fef3e`, `6e75ac76bbdbf82cc50b056a54754032ec14f03a`, `00b4a5020950057d17b167b528a2e0bc2e1d819f`, `bac90088a564db8a06394426fafd4325b16390f8`, `688070e818033bc695f07335e78b0177a061255a`, `6045df6cba1db8b94db90e4fea070e28ac8c4c8b`, `20b798e0d60bae61f97d9d1f7920ec09e65226cb`, `3cfa099737c5cf3d4fde83bfe277cc7ab7ea2384`, `d93a399ae43c2fbc618d49c2033bad33fbd608fb`, `a7f2f5c4bcfd51b2defc36d1930ca51e36bf75ea`, `52ae75bbac42bf3f5af6c1c7d02391e006f46b95`, `2b939e447fcb706e05cfea5606f986a780a3d59e`, `05502e6b6af1fe846fc936ff6bc138998be4300c`.
- Conversation commits: `9ea6b04e0a4835b350c36b8cf77976966a9211ee`, `c9f6cb6b2b6443c8f8b681846cfd247884d097d9`, `b54b3bfc309dfae016168c8bc2fecb5ef6ee4eba`, `aa28d5c36181d59cdb287c6166d1ab6de8eed8de`, `72e0d8dfe8b151efbad4074bb27fe55888fe111f`, `eb8803b771ce498197fe78ad01b20a396a011568`, `616b12a08ee32b978dda1764bb67e3fce847f006`, `64681eb7278324c25a843fa0f60cf8145a8bc552`, `9dac2342379197c20f03cdf8542957a18292962a`, `0fe198e55bbe5b9ab33bb9752534025617eeb696`, `977abd7162018a26c5918e25fc1711b7e31a4080`, `1c9269f71676b24aab6d31b82b7e50991e986177`, `91c6dab960a18ba334145ecf4262a4b859650712`, `3aa046f2f81b23ca68040dd4f980c72507fcaf7d`, `5ddb84e297158abf58a650b4b415ba5d43cfe001`.
- Canonical main protocol commits: `1b0b27df6e9bcad95df3955c574128d822e86e10` and `70b7e18faa8344d4d66b54cd4bd4dbddc4248a93`.
- No executable code or tests changed during this design/audit cycle. Documentation-only changes required no tests. CI-003 remains design-only; exact equation-selection evidence and work-exposure weight remains the sole user decision blocker.

## Consolidated follow-up decisions and implementation contracts (2026-11-30)

### User answer and operating rules

- The user selected equation-selection formula evidence weight **phi(-2) = 1 / phi(2) ≈ 0.3819660112501051**. Evidence weight is settled; the remaining CI-003 blocker is whether material-work exposure also uses phi(-2) or remains full weight 1. Recommendation: use the same phi(-2) factor to preserve proportional learning/forgetting.
- `## User task inbox` is both new-task intake and the user's answer channel for `## Blocked`. Read it every resumed session, apply answers, remove processed lines, and preserve them in Done/decision history. It is currently empty.
- The user requests no progress/status/decision/question messages in the ChatGPT chat interface; project communication is routed through `conversation.md` and `TASKS.md`.
- On a `QUEUE: SYNC` commit, finish the current micro-task and immediately re-read/switch to the updated task board. Do not wait for a later work-cycle boundary. GitHub cannot wake the agent between active work cycles.
- Blocking question commit used: `QUESTION: CI-003 — Equation-selection work exposure` (`323096f7280e2155a28f9e6b890a1200d9cfd33e`). Task-board answer/rule application: `b7135407e3cdd424910274f970cf7b277c96aa1d`. Main protocol: `8d123e0a1ee15f9fd8809255e82002c0a16bc776`; main development signal rule: `7454fe34e840610b5667d537fcb900e57faccb93`.

### Weighted mastery and evidence integrity

- Use symbolic `phi(-2)` from `src/mastery/constants.js`, not a duplicated decimal. Apply it to both success and failure Beta evidence. Proposed named API: `recordEquationSelectionAttempt(target, success, { eventId })`; do not expose arbitrary weights to unrelated callers. The raw attempt/source counters increment once; evidence mass is fractional.
- Material-work exposure remains the sole blocker: phi(-2) recommended; 1.0 remains the alternative.
- Add device-scoped idempotency IDs to formula replica records and caller-supplied IDs to MCQ event append. Formula IDs include session/activity/submission-attempt/canonical formula; MCQ IDs include session/activity/question. Check duplicates before advancing work or device revision.
- Keep new event/source metadata in v5 per-device replica records and expose source totals through `getMasteryDetails`. Preserve the exact legacy flat `readMasteryStore()` record keys asserted in `test/taxonomy_test.js`.
- Before applying evidence, checkpoint a pending event ID/payload; apply via the idempotent API; then mark it applied. Resume replays pending events with the same ID. Completion result and cursor advance in one session-envelope write.
- Regression plan includes old/new v5 round-trips, source counters, duplicate formula/MCQ event IDs, unchanged direct problem weight 1, exact phi(-2) evidence, chosen work-clock delta, and flat-record compatibility.

### Equation-selection generation and graph contract

- Expose `goalVar` from `generateProblem`. The current mastery callback couples path depth and fading; zero mastery alone yields one hop. Add a named generation profile separating minimum solution depth, fading, terminal-only statement goal, and full-given visibility while preserving ordinary generator defaults.
- Show all required givens (including constants) and only the terminal target. Keep SI/US/MIXED system mode separate from the exercise profile. Do not reveal numeric solution/reference path.
- Minimum solution depth is a hard constraint: bounded retries, then a typed unavailable result; never silently downgrade to one step.
- Pure validator: resolve active SI/US variants as `solveDAG`; initialize known variables only from visible givens; require exactly one unknown per selected relation; use AST `isolateVariable` without numeric evaluation; track producer/input dependencies; require target completion; reverse-walk target dependencies and reject irrelevant/redundant extras. Accept alternate valid paths.
- Evidence classification default: reject wrong-order/non-applicable picks with feedback but no mastery event; incomplete/abandoned paths emit no formula evidence; once target is reached, dependency-contributing equations get success evidence and applicable-but-irrelevant extras get failure evidence. Corrections are new attempts.

### Study session, adapters, persistence, and UI

- Add a third Study mode while preserving standalone Problems and MCQ. Existing views use fixed DOM IDs; initially orchestrate their panels rather than rewriting renderers. Update `loadAppMode`, `applyAppMode`, mastery sidebar routing, MCQ bank selector visibility, and app persistence handlers explicitly for Study.
- Study plan snapshots canonical selected topic leaves and MCQ bank IDs. Use recipe rounds (1–4) for quick length; Balanced Mix, Recall → Choose → Apply, and single-type focus recipes are editable. First-release adaptive ordering is mastery-informed once at session start, then persisted/immutable; not live mid-session replanning.
- Optional linked lesson bundle: MCQ recall → Equation Selection → numerical Problem share one generated problem instance. Generate lazily at first linked activity, store in a Study-specific problem-session namespace, and retain until the bundle's last linked activity completes. Other recipes may use independent problem instances.
- `problem_session.js` currently has one key (`bsme.currentProblemSession`). Add a key parameter to save/load/restore/clear while retaining the current default; Study uses a separate key. This prevents clobbering standalone progress. If a Study problem record is missing/corrupt/unresolvable, preserve the session and offer restart-with-new-ID, skip, or end—never silently replace it.
- Problem activity completes when all non-faded steps are answered; reveals are failed/answered and reported distinctly; skip never penalizes untouched steps. Study's app listener must persist problem state in the Study namespace.
- MCQ Study block gets an explicit completion callback and resumable state; preserve standalone summary/retry and keep Exam standalone initially. MCQ answer mastery is immediate. Snapshot current index, answers, timeouts, option-index projection (selected original indices + display order, not merely permutation), timer remaining/lock, elapsed offset, and pause state. Restore paused and resume from saved remaining time; Study owns pause control.
- Custom MCQ banks overwrite same title-slug ID in IndexedDB; persist per-question source fingerprints and detect changed/deleted items. Do not duplicate whole banks. Missing/changed sources trigger explicit recovery.
- Session envelope stores immutable plan/scope, materialized queue, cursor, current adapter snapshot, outcomes, status, timestamps. Restore paused; mode switch to standalone pauses and checkpoints; return offers Resume/End. New sessions cannot silently replace an active/paused session. LocalStorage failure is surfaced; preserve last known-good snapshot.
- Skip/early-end preserves existing submitted evidence and creates none for untouched material. Native metrics remain separated by activity type; never average unlike scores.

### Implementation plan and branch/file policy

- CI-003 remains planning-only pending the remaining work-exposure decision and implementation authorization. Six phases are mapped: equation core; weighted mastery; session core; adapters; Study shell/UX; integration hardening. Phases 1–3 can be isolated in parallel after the exposure decision; adapters can be split by file ownership; shared app-shell work integrates later.
- Git-tree audit: `conversation/continuous-improvement` inherits a full historical repository tree and is stale relative to current `main`; comparing it directly with current `main` shows old source differences. It is not a merge/rebase candidate. Its archive-maintained files are `conversation.md` and `TASKS.md`; no new source code or other general documentation belongs there.
- Canonical docs were corrected to distinguish inherited repository files from new archive/task-board changes. Main commits: protocol `4b655d5d6e5367481f61ffdcf447948d791a4caf`, development `c46277674d96141704f40244f7963a78e9c4a624`, AI collaboration `39d859b4354090896ff4306aaa900a5b5beb8c54`; clarified inheritance wording: protocol `c873cfde9b51ae6ce07b75329cd6951babe9be93`, development `50d520d10d4e6a996dcb9740fef7c6e59011156a`, AI collaboration `2c75c4dae4375f21f9f65a96e8c741b152e8f800`.
- Key task-board design commits include `8a4367f2ba5ebe5054943919d42431f9f70f6b44`, `619584ff1ba749cd1133d7eea1cd9304f49c5501`, `3f8ac953b0952dc1d3e7a7e6d5a2f178ba97af15`, `7c2666dc3ad85cafff5ce760e2c2b4b5c36a9f4c`, `e4ee6b95553dad5866a8373e47db92ee473d1609`, `7dd59f67920a1b49d9502454fb6236e29727aa33`, `e509b6f0a091093a39e906d5d467e80eb263a91e`, `9e1ad68c03b062d2953fd175885cc6c09f83eb17`, `21953b023d8811a008310a341a84f05fe7462047`, `382cbd45a6deac46f4c4ede602ba03481779c4a1`, `0fbd7bcf25a9f8cf07bed3aef974f036c153a35a`, `545111a3da27996476251d1a299f77c5df7a73c6`, `2a4eb128297465d8136fa2584fa81dbcb176a19e`.
- No executable code or tests changed in this design cycle. All updates were documentation/task-board changes; no tests were required.

- Propagated the user's inbox-answer and no-chat communication rules to README, Development Workflow, and AI Collaboration docs. README now explains that the inbox is also the Blocked-answer channel; development docs specify answer application/removal and immediate `QUEUE: SYNC` switching; AI-collaboration docs route agent handoffs through `conversation.md`/`TASKS.md`.
- Main documentation commits: README `08ac3e70da1f51e9626dc6f7261961423c06a39b`; development `8ce0ecd68932785811ab0562c0e350c259b49316`; AI collaboration `7888308b2658e1d762c982086bea276557f52d33`. Documentation-only; no tests required.

### CI-003 blocker answer applied — work exposure uses phi(-2) (2026-11-30)

- Read `## User task inbox` immediately at this resumed work boundary. The user answered the remaining CI-003 question: **approve the recommendation** to scale material-work exposure by the same `phi(-2)` factor as equation-selection evidence.
- CI-003 policy is now fully decided: equation-selection success and failure add fractional formula evidence `phi(-2)`; the associated material-work/decay exposure is also scaled by `phi(-2)`. Direct numerical problem-solving remains full weight `1`. Keep activity type visible in evidence/audit records and reference the symbolic helper in `src/mastery/constants.js` rather than duplicating its decimal.
- Removed the processed inbox line and blocker; preserved the decision under `Done` and the implementation contract in the CI-003 design section. Task-board commit: `ad76c437f6414b65c5db3a9f1059bf52b0e2aa3f`.
- CI-003 no longer has this policy blocker. Proceed with the next authorized design/implementation work under the task-board priority order and phase gates.

### Study setup and active UI contract refined

- Added a concrete setup/active UI contract to `TASKS.md`: top-level Problems | Study | MCQ; dedicated Study setup/resume view; shared progress/control bar across existing Problem/MCQ panels and new Equation Selection panel; one-tap recipes plus 1–4 rounds; advanced controls one level deeper.
- Unavailable-source presets are disabled with a reason rather than silently changing recipes. The setup remembers the last configuration; paused sessions offer Resume/End and cannot be silently replaced.
- Active session controls are Pause/Resume, Skip, Finish. Equation Selection uses a searchable/grouped candidate list, ordered selection tray, tap-to-add/remove, Up/Down reorder, immediate typed applicability feedback, undo, and clear complete/incomplete/irrelevant state. No drag-only interaction or reference-solution/numeric leakage.
- Session summary groups metrics by activity type, shows skipped/unfinished activities and active duration, links to separate mastery views, and never creates a combined accuracy/mastery percentage. Added keyboard/accessibility requirements.
- Task-board commit: `b42b0c63db55fe453fb82070674fc4bfb33a6b78`.

## Process correction — immediate inbox polling at every task boundary (2026-11-30)

- The user reiterated that `QUEUE: SYNC` must trigger an inbox check immediately after the currently executing micro-task, not after its parent task, phase, test, or CI run. More generally, check `## User task inbox` after every completed micro-task or task, whether or not a `QUEUE: SYNC` commit was observed.
- If tests/CI are running when a micro-task ends, leave them running and inspect/process the inbox immediately; continue with independent queued work when safe. Never wait for verification completion before checking the inbox. Do not start another micro-task before processing a `QUEUE: SYNC` signal.
- Updated canonical rules on `main`: `docs/continuous-improvement-protocol.md` commit `4d6429a185990184ebdef64e55967fee5069753f`; `docs/development.md` commit `3aa4c50116dbe08563d9302ef9e932da62f39b88`. Documentation-only; no tests required.
- Re-read `## User task inbox` after applying the current CI-003 answer and process changes; it is empty as of the latest check.
- Condensation pass: corrected this archive's opening operating model to identify both allowed files (`conversation.md`, `TASKS.md`) and to route project communications exclusively through them. The early repository/PR history is already aggregated in the opening consolidated-history section; preserve later milestone-specific verification details rather than flattening evidence needed for audit.

- Problem-generation DTO audit refinement: `generateProblem` currently exposes `givens: path.givens`, while the statement is built from a filtered `statementGivens` list that may hide mastered constants. Add an explicit `visibleGivens` field to the generated problem object and initialize equation-selection's known-variable set from that exact displayed list only. The equation-selection generation profile forces all required givens visible, but the explicit property prevents future ambiguity. Task-board commit: `35196dfb91b995aba53c47885fa170377b02c2f6`.

- Validator refinement: reject duplicate canonical `masteryId` values even when the selected relation IDs differ, so one formula identity cannot contribute twice in a single activity. Active system variants remain resolvable, but only one canonical formula occurrence is allowed. Added a regression case for duplicate canonical identities. Task-board commit: `f137406215201f676373fb77476ff07fb2e50d27`.

- Validator integration call is now explicit: pass `problem.visibleGivens`, `[problem.goalVar]`, selected relation IDs, `problem.solverRelations`, `problem.system.sys` (mode string only), and `problem.varsDb`. Never pass the numeric `problem.system` object into the validator. Task-board commit: `d0154377ba7a81f71a0be48040ba76688b029ddb`.

- Generation-depth terminology tightened: define the profile's minimum as a count of equation applications in the full non-faded solution path (`minimumEquationSteps`), not an ambiguous graph-hop label. Store this generation/difficulty profile in the Study plan for reproducibility. Task-board commit: `e3cc2f772e3beff3a5225bc4185a4a4173871f9f`.

## User authorization — CI-003 implementation and complete mastery policy (2026-11-30)

- The user updated the task board to authorize phased implementation of the unified Study experience. Authorization commit: `bd281d8c4d6f39aba87f4a8dc56a54714a14a099` (`docs(tasks): authorize phased unified Study implementation`).
- The user explicitly approved **both** equation-selection evidence mass and material-work/decay exposure at `phi(-2)`. This resolves the final CI-003 policy blocker. Decision commit: `5ab64e6a55a306c46810a44b46906a2831e49ada` (`docs(log): record approved phi work exposure decision`).
- `## Blocked` is now empty. `## In progress` authorizes Phases 1–3 as independent workstreams. The phase map now lists weighted evidence and work exposure at `phi(-2)` and is marked authorized.
- Reconciled stale exploratory statements in `TASKS.md` that still said the exposure weight was awaiting confirmation or implementation was not authorized. Updated the old equation-path evidence note and moved settled scoring semantics into implementation regression requirements.
- Task-board reconciliation commit: `ec8dc1d08f36bf0a0709d85a062c5bae861a4321`.
- Proceed with isolated implementation branches for Phase 1 equation exercise core, Phase 2 weighted mastery, and Phase 3 pure session scheduler/state. Targeted tests during iteration; each finished PR receives exact-head full verification before merge under the established CI protocol.

## CI-003 implementation authorized and parallel phase branches opened (2026-11-30)

- The user approved the recommended work-exposure policy: equation-selection contributes `phi(-2)` fractional formula evidence and advances material-work/decay exposure by the same `phi(-2)` factor. Direct numerical problem solving remains full weight `1`; MCQ mastery remains independent.
- The remaining CI-003 blocker was removed, the answer was preserved under `Done`, and stale design text that described the exposure decision as pending was corrected. The user explicitly said **Proceed**, so phased implementation is now authorized.
- Re-read `README.md`, `docs/architecture.md`, `docs/mastery.md`, `docs/development.md`, and `docs/continuous-improvement-protocol.md` before implementation. Architecture still requires separate problem and MCQ engines/evidence domains; the new Study orchestrator must remain a thin layer.
- Source audit confirms `generateProblem` currently hides the terminal `goalVar`, derives path depth from mastery and cognitive fading from the same mastery callback, and silently returns the best shallower candidate when the requested depth is unavailable. Phase 1 must decouple requested minimum depth from mastery/fading and return a typed unavailable-depth result rather than downgrade.
- `solveDAG` uses active relation variants and AST isolation. The equation-selection validator should be a pure module that consumes explicit givens/targets/relations/system mode, validates ordered applicability without numeric evaluation, and accepts alternate valid paths via dependency closure.
- Mastery source audit: `recordAttempt` currently adds full unit evidence and full material-work delta; `decayAndRecord` advances the per-device work vector and stores Beta evidence. Phase 2 will add a named, policy-owned equation-selection API with fractional success/failure evidence, proportional work exposure, source attribution, and idempotent event IDs while leaving direct `recordAttempt` unchanged. `validateMasteryReplicas` permits additive optional record metadata; preserve the exact legacy flat-record projection.
- Pure scheduler/state can be isolated from UI. Phase 3 will implement a versioned, deterministic, immutable materialized queue and state transitions in a new core module, with no `app.js` edits until adapters are ready.
- Created three independent branches from main `3aa4c50116dbe08563d9302ef9e932da62f39b88`: `feat/study-equation-exercise`, `feat/study-weighted-mastery`, and `feat/study-session-core`. Task-board commit recording branch ownership: `29cf3053887ea51e4f57b834e64835a5da2f42fc`.
- The existing test runner explicitly enumerates accepted test files in `scripts/run_tests.js`; new tests must be added to that list. The large graph/property suite lives in `test/run_test.js`, while focused mastery tests are in `test/mastery_selection_test.js` and `test/taxonomy_test.js`.

### CI-003 phased implementation progress — PRs #83–#85 (2026-11-30)

**Phase 1 — Equation-selection core (`feat/study-equation-exercise`, draft PR #83)**
- Added `src/core/equation_path.js`: pure ordered relation-path validation, active-variant resolution, AST isolation checks, alternate-path acceptance, target dependency closure, and solver/assessability filtering. Added tests for multi-step and alternate paths, wrong order, duplicates, unknown/redundant/irrelevant equations, unreachable targets, multiple targets, variants, and non-isolatable relations.
- Extended `generateProblem` with `generationProfile.minimumSteps` and `disableFading`; minimum depth is hard, bounded by the existing draw budget, and returns `ProblemGenerationDepthError` instead of silently downgrading. Public problem objects now expose `goalVar` and `targets`.
- Early targeted CI found the original self-referential fixture was in fact isolatable under the CAS contract. Replaced it with the known non-invertible relation shape already used by `test/run_test.js`. Latest PR head `e11147c8654877c6524ac27fee587662595f990b`; latest run #748 is queued. Previous #737 and earlier heads failed only the obsolete fixture assertions; do not mark phase complete until latest targeted run is green.

**Phase 2 — Weighted mastery (`feat/study-weighted-mastery`, draft PR #84)**
- Added `recordEquationSelectionAttempt(target, success, { eventId })`; the fixed policy is private to the named API: `phi(-2)` success/failure evidence and `phi(-2)` work exposure. Direct `recordAttempt` remains full weight 1.
- Added optional source-attribution counters and processed event IDs to v5 replica records, with additive validation and idempotent replay. `getMasteryDetails` exposes source totals. Preserved the exact five-key legacy flat mastery projection; the first targeted run caught that aggregate source fields had leaked into it, and this was corrected.
- Follow-up audit found legacy migration and prerequisite evidence writes could overwrite optional source metadata; they now preserve counters and event IDs. A regression asserts ancestor evidence cannot erase the source counters or dedupe ledger. We also encapsulated the fixed factor so unrelated callers cannot supply arbitrary evidence/work weights.
- Latest branch head `6c462c7ac32ec51c3a0b7db56b456b99737e7d3c`; run #741 pending. Run #739 is in progress on the preceding head; run #735 failed only the legacy flat-record exact-key assertion before the compatibility fix. Latest regression commit `a3faacb31a2a44661ce43f8ccd1f526adfc9702f` has run #740 superseded/cancelled; #741 currently targets `6c462c7`, so a new run for the newest commit is expected.

**Phase 3 — Session core (`feat/study-session-core`, draft PR #85)**
- Added `src/core/study_session.js`: Study plan and recipes, source-scoped deterministic queue materialization, linked bundle IDs, grouped adaptive ordering, immutable queue snapshots, pause/resume/checkpoint/complete/skip/early-end transitions, versioned localStorage persistence, paused restore, and explicit storage errors.
- Added tests for exact recipe quotas, stable IDs, same-topic linked bundles, deterministic adaptive ordering, pause/resume, exactly-once completion, early end, corrupt queue edits, and last-known-good storage preservation.
- Initial targeted run #736 passed. Subsequent hardening made queue validation linear-time, requires contiguous linked groups, preserves final-activity duplicate callback idempotency after the session is ended, and validates queue-to-plan scope/slot integrity. Latest run #744 is in progress.

- Latest task-board checkpoint: `cbbbe99ced5b01e542c602d34c1d296f67bc0048`. The archive inbox was checked immediately after the task-board update and was empty.

### Chat keepalive preference updated (2026-11-30)

- User clarified that minimal chat messages are useful/needed to keep work moving and the active conversation alive. Send extremely brief progress pointers occasionally; when a blocking question is committed, simply direct the user to check `TASKS.md` → `Blocked`. Do not send long progress reports or per-microtask narration in chat.
- Durable records still belong in `conversation.md` and `TASKS.md`; chat is a minimal keepalive/pointer only.
- Updated canonical docs on `main`: `docs/development.md` commit `da210db2ae143b36ea06c6262f28684bfc297bab`; `docs/continuous-improvement-protocol.md` commit `0a4cbeb8a5c1846a493bc1667216fbb7ab609f9d`. Updated task-board policy in commit `462b69969ac744b5c15da93f4ef02ca3ca074565`. No tests required for documentation-only changes.

### CI-008 — Test-suite throughput research (2026-11-30)

**Measured baseline**
- Inspected successful full workflow run `#46433379934` on `feat/study-equation-exercise`. The `Run full verification` step invoked `npm run audit`; its Node test suite reported **763 passed, 0 failed in 302.02 s**. The full job ran from 13:55:56Z to 14:01:10Z (~5m14s).
- `npm ci` completed in ~0.63 s with the existing npm cache. After tests, jscpd + knip + a redundant registry regeneration took roughly 2.6 s combined. These are not the first optimization targets.
- The repo is public. GitHub's current public `ubuntu-latest` standard runner is 4 CPU / 16 GB RAM. Node 24 CLI test-runner default concurrency is `os.availableParallelism() - 1`, i.e. 3 file workers on a 4-core runner. Test files use process isolation by default; each file's tests run within one process/thread.
- In a recent 12-run sample for active Study PRs, 9 workflow runs were cancelled as new commits arrived. Six cancelled full-verification steps had already run for 42, 153, 34, 54, 23, and 39 seconds: **345 seconds (5m45s) of full-suite work discarded**, in addition to cancelled targeted work. On PR `synchronize`, the current workflow starts both `targeted` and `full`; workflow-level `cancel-in-progress: true` cancels the previous run for that branch.

**Test-runner structure**
- `scripts/run_tests.js` supplies 36 test files to `node --test` and uses the custom `scripts/quiet_reporter.js`, which currently reports only aggregate elapsed time. The main `test/run_test.js` is 73,609 bytes and contains repeated per-topic validation, generation, and derivation loops across the full topic inventory. `test/powerplant_design_topics_test.js` is 44,183 bytes and includes multi-system and multi-sample numerical checks.
- A preliminary search of filesystem-mutating test files found their fixtures use unique `mkdtempSync` roots. This supports process isolation, but is not yet a complete shared-side-effect audit; do not raise concurrency or disable isolation based on this partial check.

**Recommended optimization sequence (no coverage/assertion reduction)**
1. Add low-overhead timing diagnostics to the reporter: per-file duration from Node's `test:summary` events and slow-test durations from `test:complete`. This will reveal the actual critical path and support evidence-based balancing.
2. Benchmark Node 24 `--test-shard` across 3–4 independent GitHub-hosted runners. It partitions test files; every shard must succeed before the aggregate full-verification check passes. Balance groups using measured file timings rather than file count alone. Keep the current process isolation and all test files. If the single large `run_test.js` dominates one shard, split its independent describe suites into separately bootstrapped test files only after profiling.
3. Keep all static audits in the final gate. Their current ~2.6-second contribution is negligible, but they can be a separate parallel job if the workflow is already being refactored.
4. Do not initially change `--test-concurrency` from its current default of 3; benchmark 3 vs 4 only after per-file timings and shared-side-effect audit. Do not use `--test-rerun-failures` as a replacement for a full gate, do not disable process isolation, and do not skip/reduce test loops.
5. Avoid repeating the 302-second full suite on every intermediate PR push: retain targeted tests on every PR update, and perform the full audit on `main` pushes plus an explicit blank-input `workflow_dispatch` against the final exact PR head. The workflow already has this manual full-verification input path. This trigger-policy change needs user approval because it makes final PR verification an explicit dispatch.

**Decision request**
- Added `CI-009` under `TASKS.md` → `Blocked`, using the required commit subject `QUESTION: CI-009 — full-suite trigger policy` (task-board commit `a5b2a27e149c54680bac7df1e97f00fc36f3ef7d`). Option A approves targeted-per-push + final manual full verification, then timing/sharding. Option B retains full automatic verification on every PR synchronize and focuses on timing/sharding only. No workflow behavior was changed during research.

**Official references**
- Node.js v24 CLI: `--test-concurrency` default and `--test-shard`: https://nodejs.org/download/release/v24.22.1/docs/api/cli.html
- Node.js v24 test runner: process isolation, per-file concurrency, and per-file/per-test timing events: https://nodejs.org/download/release/v24.22.1/docs/api/test.html
- GitHub Actions concurrency and cancellation semantics: https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- GitHub-hosted runner specifications: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

### CI-003 PR #83 review finding — typed minimum-depth failure (2026-11-30)

- PR #83 (`feat/study-equation-exercise`, head `37f3f5faa987e0e020e3d8b9fc5e1e21cf42db0f`) passed its current full workflow (#46433379934: 763 passed / 0 failed), but source review found a missing regression in the new hard-depth failure contract.
- `generateAutonomousProblem()` returns `null` when it cannot find a path satisfying `minimumSteps`; `buildProblemOnce()` propagates that `null`. In `generateProblem()`, `depthMisses` increments only when a non-null problem has too few solution steps. Therefore the normal no-eligible-path case leaves `depthMisses === 0` and falls through to a generic error instead of the documented `ProblemGenerationDepthError` after the bounded draw budget.
- Posted a PR review comment anchored at `src/core/problem_gen.js:637` (review ID `6114043789`). Requested a `generateProblem()`-level regression for a topic unable to satisfy the requested depth and typed failure after the bounded retry budget. PR remains draft; do not merge until fixed and reverified.

### CI-003 PR #84 review — old v5 compatibility regression requested (2026-11-30)

- PR #84 (`feat/study-weighted-mastery`, head `6c462c7ac32ec51c3a0b7db56b456b99737e7d3c`) passed full CI #46431848866. Source audit confirmed `phi(-2)` is applied to both success/failure evidence and material-work exposure; direct problem attempts remain weight 1. The legacy flat mastery store is intentionally kept as a stable projection, while source counters and processed IDs remain in v5 replica records. Ancestor/related writes and legacy v4 merge preserve the new metadata.
- `validateMasteryReplicas()` correctly allows the four new metadata fields to be absent, so older v5 snapshots should remain valid. However, current tests only prove new-format v5 export/import; they do not explicitly import a pre-change v5 record with all four optional keys absent. Posted an inline review comment at `src/mastery/storage.js:101` requesting that compatibility regression (review ID `6114072961`).
- PR #84 remains draft; do not merge until the old-v5 compatibility regression is added and targeted/full verification is green.

### CI-003 PR #85 review — persisted plan/queue validation gaps (2026-11-30)

- PR #85 (`feat/study-session-core`, head `891e807ae3f9b1e84ba9ec2c2382eb8d511dd965`) passed current full CI #46432261937. The pure scheduler/state module has good coverage for seeded quotas, grouped lesson order at materialization, pause/resume, activity completion, and storage write failure.
- Review found two persistence-integrity gaps. First, `validateStudyPlan()` checks recipe activity types but never validates `generationProfile`; a modified saved plan can omit/change `minimumSteps` and still restore, bypassing the hard minimum-depth rule. Second, `validateMaterializedQueue()` validates slots and scope but not full recipe projection, bundle ID/role, MCQ block size, fixed recipe order, or contiguous/in-order groups. A tampered queue can therefore pass while breaking Recall → Choose → Apply or losing the shared problem scenario.
- Posted inline review comments at `src/core/study_session.js:188` and `:390` (review ID `6114090870`), requesting generation-profile validation and queue/recipe integrity checks plus tampering regressions. PR remains draft; do not merge until addressed and reverified.

### CI-003 Phase 4 source audit — problem/MCQ adapter contracts confirmed (2026-11-30)

- Re-read README, Engineering Philosophy, Architecture, Mastery, Development Workflow, and the current adapter source before continuing Phase 4 planning.
- `src/core/problem_session.js` has one fixed key (`bsme.currentProblemSession`) and current APIs `saveProblemSession(topicId, problem, storage)`, `loadProblemSession(storage)`, `restoreProblemSession(topics, selectedTopicIds, storage)`, and `clearProblemSession(storage)`. Keep the existing storage argument and default key; add the optional namespace/key after `storage`. This preserves standalone behavior while Study uses its own key.
- `app.js` currently supports only `problems` and `mcq`. `applyAppMode("mcq")` calls `refreshMcqMode()`, which calls `renderMcqSets()` and resets the MCQ module to setup. The problem-session event listener saves only while `appMode === "problems"`. Study mode must explicitly pause/checkpoint before mode changes and restore the plan's topic scope when returning.
- `src/ui/mcq_view.js` keeps phase/mode/items/index/answers/timed-out indices/pause state private. `startNewMcqBatch(customItems)` accepts materialized items but resets all progress and has no completion callback; `finishSession()` always transitions to the standalone summary. Mixed blocks need an explicit entry/resume API, serializable snapshot/restore, and completion callback that returns to the Study scheduler without the standalone summary. Keep Exam Mode standalone.
- `src/ui/mcq_timer.js` countdown respects pause, but `finishSession()` calculates elapsed time as `Date.now() - sessionStartMs`, including paused time. Add an active-time snapshot/restore contract and preserve remaining per-question countdown/lock state; Study owns pause/resume in mixed mode, while standalone controls remain intact.
- `src/mcq/engine.js::buildSessionItems()` applies shuffle/subset selection and then drops original option indices, retaining only displayed text and answer letter. Persist the exact selected original option indices in display order plus a source fingerprint; reconstruct without reshuffling and detect bank/source changes.
- Added these verified implementation constraints to `TASKS.md` in commit `c7f3fa2e8e42d4ec2bf1f96df1dd94306d232732`. No code changes or tests were made during this Phase 4 source audit.

### CI-003 review fixes committed and targeted/full status (2026-11-30)

- **Phase 1 / PR #83:** fixed the no-path hard-depth classification so every failed draw with `minimumSteps > 1` increments `depthMisses`; bounded exhaustion now raises `ProblemGenerationDepthError`. Added a `generateProblem()`-level regression using a single-step-only topic and asserting the typed error, requested depth, and 20-attempt budget. Commit `2174e316703adcaf7b1df6f506b82a929ccbf862`. Targeted job passed; full run #46440757927 passed **764 tests, 0 failures in 245.79 s**, plus jscpd and knip. Resolved review thread `PRRT_kwDOVizV0869jqm5`.
- **Phase 2 / PR #84:** added an explicit pre-change v5 snapshot regression by removing all four newly optional metadata fields from an exported v5 record, importing it, checking legacy score/evidence, then recording a new equation-selection attempt. Commit `3d7213e49b11968e8ca86845f9c63ca8f8e2131f`. Targeted job passed; full run #46440864700 was still running at the latest check.
- **Phase 3 / PR #85:** added required generation-profile validation (`minimumSteps` positive safe integer, `disableFading === true`) and queue integrity validation for exact activity IDs, recipe projections, bundle IDs/roles, block sizes, fixed order, adaptive round/group contiguity, and in-group order. Added tampering regressions for invalid profiles, removed bundle IDs, changed roles, fixed-order changes, and split adaptive groups. Commit `3189703c42b207482ec4cd949f2854e679c1af21`. Targeted job passed; full run #46441112192 was still running at the latest check.
- Updated `TASKS.md` with exact heads and verification status in commit `3a45ba66d749119bf1f80acd98d586a55843d0da`. All three PRs remain draft; merge only after exact-head full verification is green and review threads are resolved.

### CI-003 phases 1–3 exact-head verification complete (2026-11-30)

- PR #83 / Phase 1: head `2174e316703adcaf7b1df6f506b82a929ccbf862`; targeted and full run #46440757927 green; **764 passed / 0 failed in 245.79 s**; duplicate and dead-code audits green; review thread resolved.
- PR #84 / Phase 2: head `3d7213e49b11968e8ca86845f9c63ca8f8e2131f`; targeted and full run #46440864700 green; **757 passed / 0 failed in 336.07 s**; duplicate and dead-code audits green; legacy-v5 compatibility review thread resolved.
- PR #85 / Phase 3: head `3189703c42b207482ec4cd949f2854e679c1af21`; targeted and full run #46441112192 green; **765 passed / 0 failed in 243.52 s**; duplicate and dead-code audits green; both plan/queue integrity review threads resolved.
- These test counts are per branch (each branch carries its own phase changes); they are not a cumulative final-main count. All three PRs remain draft. Task board updated in commit `2cf01b77c4d8d2229465f9d9b8da568078daffdf`.
- The next integration step is to make the three exact-head verified PRs ready and merge in dependency-aware order, then verify the final integrated main head. Avoid duplicate full verification on ready-for-review until CI-009's trigger-policy question is answered; do not change workflow behavior unilaterally.

### CI-009 implementation and Phase 4 primitives started (2026-11-30)

- User approved recommendation A: targeted tests on each PR update; full audit on `main` pushes and explicit blank-input `workflow_dispatch` against final exact PR head. Decision applied in `TASKS.md`; no longer blocked.
- Created draft PR #87 `ci/test-throughput-optimization` (head `1df0e6491436bc8843fe6ee3d262a51b39e2c817`). It changes workflow triggers so PR `synchronize` runs targeted tests only; full runs on `main` pushes, non-draft PR opened/reopened/ready-for-review, and blank-input dispatch. Full job checks out `pull_request.head.sha || github.sha` and asserts `git rev-parse HEAD` matches. Full verification sets `BSME_TEST_TIMINGS=1`; the reporter collects Node `test:summary` per-file durations and `test:complete` per-test durations and prints the slowest 10 files/tests. Added reporter regression test. Targeted CI #46443624568 passed; full correctly skipped while PR is draft.
- Important correctness discovery: previous PR full runs used default `actions/checkout` on the synthetic `refs/pull/<n>/merge` commit, not the exact PR head SHA. The new full job explicitly checks out and verifies the head SHA. Existing green runs for PRs #83–#85 are therefore merge-ref integration checks, not final exact-head checks; they must receive a new exact-head full run after this workflow change is merged.
- Verified workflow behavior on draft PR opens: PR #86 and PR #87 each ran targeted only, with `full` skipped. This confirms intermediate draft/PR-update work no longer starts the 5-minute full suite. `main` pushes and final verification dispatch retain the full gate.
- Phase 4 independent primitive PR #86 `feat/study-problem-session-namespace` head `10bfddc32aecb9c96b69210d603c50a3eabae332`: added optional storage-key arguments after existing storage parameters and a distinct Study key; tests prove Study save/restore/clear cannot overwrite standalone problem progress. Targeted CI #46442560347 passed; full skipped while draft.
- Phase 4 independent primitive PR #88 `feat/study-mcq-option-projection` head `733e3d992911c26e5b4aff9cfa2d5ab80e764121`: `buildSessionItems` now retains original option indices in display order and a stable source fingerprint; `restoreSessionItems` reconstructs from bank data without reshuffling and throws on changed source/invalid projections. Tests cover pinned options, subsets, exact restore, source changes, and invalid projections. Targeted CI #46444120193 was still running at the latest check.
- Task-board update commit: `168953662d85a485767fb49eb5926f733fcbaf1b`. Next: finish PR #87 targeted validation, make it ready to trigger an exact-head full run, inspect timing diagnostics, then choose balanced shards from measured timings. Keep Phase 4 PRs draft until their adapters are complete.

### CI-009 test-throughput audit — first evidence (2026-11-30)

- The user task to research faster test execution is being handled under CI-009; CI-008 already preserves the earlier initial research. Main full run #46415407912 took 318.97 s for 753 passing tests; a later baseline recorded 302.02 s for 763 tests. The log shows `npm ci` ~1.5 s, `clean_mcqs` ~0.03 s, registry generation ~0.2 s, jscpd ~0.5 s, and the redundant second registry generation ~0.2 s. The test phase dominates; optimizing setup/audit overhead is low leverage.
- `scripts/run_tests.js` executes 36 explicit test files with Node's process-isolated `--test` runner. Node 24 CLI defaults to `os.availableParallelism() - 1` child test processes. The large matrix test `test/derivation_matrix_test.js` independently starts `os.availableParallelism()` worker threads. This nested parallelism likely oversubscribes the four-core GitHub runner when the outer runner also has other test-file processes active. This is a hypothesis to validate with timings and controlled concurrency experiments, not yet a proven cause.
- Large test-file candidates from source size: `test/run_test.js` ~73.6 KB and `test/powerplant_design_topics_test.js` ~44.2 KB. File size alone is not runtime evidence; use timing data before splitting or restructuring.
- Node 24 supports per-file summaries (`test:summary`, only with process isolation) and per-test completion timings (`test:complete`). Official Node v24.22.1 docs confirm these event payloads and file-level summaries: <https://nodejs.org/download/release/v24.22.1/docs/api/test.html>. It also supports test sharding; use measured duration-balanced groups rather than assuming equal test-file costs.
- Existing PR #87 `ci/test-throughput-optimization` was reviewed: it changes CI triggers so PR updates run targeted tests, while full verification remains mandatory on main pushes and via explicit blank-input workflow dispatch against the final exact PR head; the full job checks out and asserts that exact SHA. This matches the documented final-verification policy and avoids repeated full runs on intermediate PR commits. Timing instrumentation was checked against Node's documented event contracts.
- PR #87 was marked ready after its targeted run #46443624568 passed. Full exact-head run #46449743992 is in progress; checked-out SHA verification passed. The task board now records this state and the next measurement steps (task-board commit `57366ba6588293b38e3ffc41cf31872d927f91aa`).
- Next: obtain the per-file/per-test timing output from run #46449743992; then benchmark a controlled strategy for the matrix worker pool and/or balanced multi-runner shards. Preserve all 763+ tests, assertions, process isolation, duplicate scan, and dead-code audit. Do not claim a speedup until repeated same-runner before/after measurements establish it.

- Additional baseline comparison from four earlier full runs: #46439270107 = 220.25 s / 753 pass; #46440757927 = 245.79 s / 764 pass; #46440864700 = 336.07 s / 757 pass; #46441112192 = 243.52 s / 765 pass. Including #46415407912 at 318.97 s, the five-run range is 220.25–336.07 s and median 245.79 s. The large spread means future speed claims need repeated measurements under comparable runner conditions; test count alone does not explain the variation.
- GitHub's official runner reference confirms public-repository `ubuntu-latest` jobs use a 4-vCPU, 16-GB VM and are free/unlimited for standard runners: https://docs.github.com/en/actions/reference/runners/github-hosted-runners. Node v24.22.1 CLI docs confirm `--test-concurrency` defaults to `os.availableParallelism() - 1` and `--test-shard` splits the test-file set into N shards: https://nodejs.org/download/release/v24.22.1/docs/api/cli.html.
- This makes a 4-shard CI experiment feasible without per-minute billing on this public repository, but file-count sharding may be imbalanced. Prefer timings-informed groups or isolate the derivation matrix on its own runner if its per-file duration confirms it dominates.

### PR #87 full-run timing result — matrix is the bottleneck (2026-11-30)

- PR #87 full exact-head run #46449743992 passed: 754 tests passed, 0 failed in 225.60 s; duplicate-code and dead-code audits also passed. Exact checked-out SHA was `1df0e6491436bc8843fe6ee3d262a51b39e2c817`. The workflow's full job and targeted-skip behavior both match the new final-head policy.
- Per-file timings: `test/derivation_matrix_test.js` 225.38 s (one test); `test/unit_catalog_test.js` 18.25 s (29 tests); `test/run_test.js` 16.76 s (234 tests); `test/ctx_test.js` 3.38 s; `test/powerplant_design_topics_test.js` 0.53 s. The matrix file is effectively the entire wall-clock bottleneck; do not prioritize the large source files by byte size.
- The matrix's 225.38 s is its own wall-clock duration, not an additive sum with other file times. The next largest tests overlap while it runs. This confirms the matrix should be the optimization target.
- Task board updated with exact run and timing evidence: commit `3ce54b6896271e8752a3767197796dd71283ce37`. Next step is to merge the fully verified CI/timing PR, then prototype topic-group distribution of the existing matrix checks across multiple public 4-vCPU runners. Keep all topic/system/seed/step combinations and validation assertions; measure the full wall-clock gate.

### PR #87 merged — CI final-head policy and timing diagnostics (2026-11-30)

- PR #87 `ci(tests): reduce redundant full runs and report timings` was squash-merged after targeted CI #46443624568 and exact-head full CI #46449743992 both passed. Merge commit: `dd12dd23fc09123e0eba19f7f11329ccc1a1117b`.
- The full workflow now runs targeted tests on PR updates and retains full verification on main pushes, non-draft PR open/reopen/ready events, and explicit blank-input `workflow_dispatch` against the exact final PR head. It asserts the checked-out SHA and reports per-file/per-test timings. This avoids redundant full runs on intermediate commits without weakening the final gate.
- Main post-merge verification #46450815564 and Pages deployment #46450815283 were triggered and are in progress. Task-board update commit: `7b9e4fbe51cc8f21bec46e2a6685706d7dc1b982`.

### Post-merge verification and distributed matrix prototype (2026-11-30)

- PR #87 merge commit `dd12dd23fc09123e0eba19f7f11329ccc1a1117b` passed main full verification #46450815564 and GitHub Pages deployment #46450815283. Both reached terminal success.
- While those runs were active, the independent MCQ Study resume PR #88 failure was diagnosed: `src/mcq/engine.js` retained the old `return packedList.map(...)` builder tail after the new exported restore function, leaving a top-level `return` and causing `SyntaxError: Illegal return statement`. Removed only that obsolete duplicate block in commit `9455fee5d78f27fad86962d3dd03e4073401ee3d`. Targeted tests and full run #46450524951 both passed on that exact head. PR #88 remains draft and its base is stale relative to the new main; rebase/update and reverify before considering merge.
- Created PR #89 `ci/distributed-derivation-matrix` from main. Commit `4e7d7802588258613538d2ea1946765f7ebc2fb6` adds deterministic modulo partitioning of topic IDs, include/exclude selection for the test runner, partition/selection regression tests, and a workflow with eight independent matrix jobs plus a rest/audit job and one `full` aggregator. Each shard runs the existing full matrix test over its assigned topics using all four runner cores; the rest job runs `npm run audit` excluding only the separately executed matrix file. The aggregator fails unless every shard and the rest/audit job pass. No topic, mode, seed, unit level, case, or assertion is intentionally removed.
- PR #89 is draft; targeted CI #46451897684 is running. The exact-head full verification will be triggered by marking it ready once targeted checks pass. Measure each shard's elapsed time and case count; if modulo assignment is imbalanced, adjust grouping based on observed timings.
- Task board update with current PR/CI state: `aa04a320b86e3600a0aaf8f3510ee367ba668d0e`.

- PR #88 follow-up: after the syntax fix and green targeted/full run #46450524951, merged the current main commit `dd12dd23fc09123e0eba19f7f11329ccc1a1117b` into `feat/study-mcq-option-projection` using merge commit `29c42a7cb6e3bfa964e48867b53c47657ab1fdcc`. This brings the new final-head-only CI workflow/timing reporter into the feature branch. Updated-head targeted run #46452170255 is in progress; PR remains draft pending targeted success and a new exact-head full run. Task-board update: `012ed73cc7bb48b6a5899684cb67309b3fc93047`.

- PR #89 targeted-workflow correction: the first draft mapped `test/derivation_matrix_test.js` through the generic `test/*.js` rule, which caused the 225-second full matrix to run on every PR synchronize. This was detected before final verification. Extracted the environment-to-topic-scope logic into the tested `selectMatrixTopics()` helper and added a specific targeted-workflow mapping from changes to `derivation_matrix_test.js` to the fast `run_hygiene_test.js` contract suite. The full matrix now runs only in the eight-shard final verification. Commit: `57517a4ec80547abbc1aee1f1a9ef3f803c25d9d`.
- The old targeted run #46451897684 is still in progress; the corrected run #46452547940 is queued/pending behind it. Both are on the same PR branch concurrency group. Task-board update: `2ef87ced5a057ffe573cfe685d3d9b9353278491`.

- PR #89 targeted correction verified: the original full-matrix targeted run #46451897684 was cancelled after the workflow fix; corrected targeted run #46452547940 passed. The matrix helper contract tests run through `test/run_hygiene_test.js` on synchronize, so PR updates no longer execute the 225-second matrix.
- PR #89 was marked ready for review on exact head `57517a4ec80547abbc1aee1f1a9ef3f803c25d9d`. Exact-head distributed full verification #46452750091 was queued. It will test eight matrix shards, all non-matrix tests, duplicate scan, dead-code scan, and the `full` aggregator.
- Task-board commit recording PR #89 ready state: `a6c22155549290c8a563416ed512dcf7be27264f`.

- PR #89's first distributed full run #46452750091 failed in the reporting tail after completing matrix work: the test refactor had moved `shardIndex`/`shardTotal` into the helper call but the timing label still referenced the old local names. All completed shard jobs showed `ReferenceError: shardIndex is not defined`; no derivation-matrix assertion failure was reported. Rest tests and audits passed. Corrected by restoring the local environment variables and passing them to `selectMatrixTopics()` in commit `3f2e50efc2d80839b4c2d4fb04c38bd916bce90d`.
- Partial timings from five completed shards before the diagnostic exception: shard 0 10.94 s; shard 4 9.87 s; shard 5 18.59 s; shard 6 12.64 s; shard 7 14.09 s. These are only preliminary, incomplete measurements; shards 1–3 did not all reach terminal output before the run was cancelled by the next commit.
- Targeted run #46453159140 passed on exact head `af698fd7825173f242958794896565c76cd4f368`; it exercises shard 0 and the partition contracts without running all matrix topics. PR #89 was cycled draft→ready to retrigger the exact-head distributed full verification #46453336631, now queued.
- Task-board update: `69b33fb2a056fee017d6c6b432f7b06d57fb6d0b`.

### PR #89 distributed matrix benchmark — full coverage green, imbalance identified (2026-11-30)

- Exact-head full verification #46453336631 passed on `af698fd7825173f242958794896565c76cd4f368`: rest suite 757 passed / 0 failed; eight matrix shards each passed; duplicate-code and dead-code audits passed; `full` aggregator passed. Total logical tests: 765 (757 rest + 8 shard wrappers).
- Matrix shard results, with every topic assigned exactly once: shard 0 = 8 topics / 17,573 cases / 1,740 expected skips / 10.63 s; shard 1 = 8 / 25,639 / 2,511 / 50.56 s; shard 2 = 8 / 43,133 / 23,979 / 120.71 s; shard 3 = 8 / 31,231 / 2,722 / 118.69 s; shard 4 = 7 / 17,176 / 1,737 / 12.66 s; shard 5 = 7 / 22,149 / 2,390 / 22.20 s; shard 6 = 7 / 22,580 / 3,730 / 16.99 s; shard 7 = 7 / 18,150 / 1,741 / 13.81 s.
- Across all shards: 197,631 matrix cases and 40,550 expected unit levels outside the sig-fig display range. The skip total matches the previous monolithic baseline, supporting that the complete matrix was partitioned rather than reduced.
- Workflow wall time was about 138 s (15:42:04Z start to 15:44:22Z terminal update), compared with the 225.60 s monolithic baseline: approximately 38.8% faster. However, modulo grouping is strongly imbalanced: shards 2 and 3 took ~119–121 s, shard 1 took 50.56 s, while the others took 11–22 s.
- Next optimization: increase to 16 shards. Since modulo-16 partitioning splits each current modulo-8 group into two deterministic subgroups, it should split the heavy shards 2 and 3 while retaining exact-once topic assignment. Add 16 to partition-contract tests, set workflow matrix indices 0–15 and targeted shard total 16, then rerun exact-head verification. Compare total cases/skips and longest shard; no test/coverage reductions.
- Task-board commit with current benchmark and next step: `ca2965552741d4ffbe42163a85be42d65c147e2e`.

### PR #88 reporter-test failure diagnosis and repair (2026-11-30)

- Updated-head full run #46452338215 failed only in `test/reporter_test.js`. The PR #88 branch had merged PR #87's `quiet_reporter.js` and workflow but omitted PR #87's third changed file, `test/reporter_test.js`. The old test helper inherited `BSME_TEST_TIMINGS=1` from the full CI step into its nested sample process, so the reporter emitted timing diagnostics where the regression expected a single quiet summary. This is a real test-harness integration failure, not an MCQ implementation failure.
- Synced the exact current-main `test/reporter_test.js` into PR #88 in commit `e226750d109ba33bcc8a2520f9d75b236e14884a`; the updated helper explicitly removes `BSME_TEST_TIMINGS` unless the timing-specific case requests it. Targeted CI #46453826266 passed; exact-head full CI #46454304894 is running.
- Task-board update: `2fb9e0e12da1374fa047b32741ef7a5aa64bd1e8`.

### Sixteen topic-shard benchmark and work-item repartition (2026-11-30)

- The exact-head 16-topic-shard full run #46454554093 passed all 773 tests and audits, with 197,631 matrix cases and 40,550 expected skips. It took about 168 s (25.5% faster than the 225.60 s baseline), worse than the earlier eight-topic-shard result (138 s).
- Per-shard durations were: 0 5.24 s; 1 6.30 s; 2 7.23 s; 3 7.30 s; 4 6.58 s; 5 8.96 s; 6 9.83 s; 7 6.38 s; 8 8.54 s; 9 79.35 s; 10 87.06 s; 11 148.09 s; 12 8.56 s; 13 3.02 s; 14 5.38 s; 15 2.83 s. Shard 11 still contained an indivisibly heavy topic, so adding more topic shards alone is not a sufficient partition strategy.
- Refactored the matrix work inventory on PR #89 head `ab6a3117f2d80a47a365cc3efdaeffe784ece527`: each topic now contributes five independent work items—Layer 1 SI, Layer 1 US, and Layer 2 SI, US, MIXED. Seeds and existing deduplication remain inside each work item. The 300 work items are partitioned across 16 shards, allowing one expensive topic to span multiple runners. `runMatrixForTopicIds()` remains as a compatibility wrapper for existing diagnostic callers.
- The first targeted run #46455952345 failed before tests started because the targeted workflow treated `test/matrix_worker.js` as a standalone test file. Audited all non-test helper files under `test/` and expanded the path mapping for matrix, LaTeX, topic-mix, validator, MCQ, and fixture helpers. Corrected workflow commit: `2012ffe2e19f1117988e0a40606289f6e997cac6`. Updated targeted run #46456454044 is in progress.
- Task-board commit: `924fc30a4a022ef3afc88a7e0abe717c30be3934`.

### Topic × system/mode work-item sharding implemented (2026-11-30)

- PR #89 head `ab6a3117f2d80a47a365cc3efdaeffe784ece527` initially failed targeted CI #46455952345 before test execution because the workflow treated the newly changed worker helper as a standalone test file. The workflow helper map was expanded in commit `2012ffe2e19f1117988e0a40606289f6e997cac6` to route matrix/LaTeX helpers to a representative matrix shard plus hygiene contracts, topic-mix helpers to mastery selectors, validator helpers to their owning tests, and nested powerplant fixtures to their test.
- Targeted CI #46456454044 passed on the corrected work-item refactor. The exact-head full verification #46456686360 was queued after cycling PR #89 draft→ready.
- Work-item contract: each topic creates two Layer 1 work items (SI, US) and three Layer 2 work items (SI, US, MIXED). The existing seed loops, Layer 1 duplicate-system-state seed suppression, derivation/LaTeX assertions, and Layer 2 generator checks stay inside those items. The full inventory is partitioned exactly once across 16 shards; worker threads distribute each shard's items over the runner's available cores. `runMatrixForTopicIds()` remains as a wrapper for existing diagnostic callers.
- Regression coverage now verifies five items per topic, uniqueness of each topic/layer/system-or-mode combination, exact-once partitioning for 1/2/4/8/16 shards, topic-filter behavior, invalid/empty shard rejection, and test-runner include/exclude selection.
- Task-board update: `46f753dfec175c2d3a00d9c04ec2f5cd477ff1f0`.

### PR #89 merged — 65% faster full verification with complete matrix coverage (2026-11-30)

- PR #89 `ci/distributed-derivation-matrix` was squash-merged after exact-head full verification #46456686360 passed. Merge commit: `53bc21721665f830e964c59571ccc41014bb999f`.
- Verification totals: remaining suite 758 passed / 0 failed; 16 matrix shard wrappers passed; total 774 passed / 0 failed. Duplicate-code and dead-code audits passed. Duplicate scan reported 46 clones under the existing accepted policy; it did not fail.
- All 197,631 matrix cases and 40,550 expected sig-fig skips were preserved exactly, matching both prior distributed runs. The 16 work-item shard times ranged from 4.81 to 61.26 s; the longest was 61.26 s.
- Full workflow wall time: 79 s (15:59:44Z–16:01:03Z) versus 225.60 s baseline, a 65.0% reduction. The work-item partition successfully split heavy topics across runners; this is the first materially strong result without reducing coverage.
- Main post-merge full verification #46457207919 and GitHub Pages deployment #46457207616 were triggered and are in progress. Task-board update: `e3ee2ebe54f3f316950fc476b41c34d305c83fca`.
