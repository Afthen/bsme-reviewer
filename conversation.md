# BSME Reviewer — Continuous Improvement Log

> This branch is a durable conversation and engineering-context archive. It is intentionally separate from production and must never be merged into `main`.

## Operating model

- Repository: [Afthen/bsme-reviewer](https://github.com/Afthen/bsme-reviewer)
- Production integration target: `main`.
- Quiz-bee handout source: `pending-aggregates-quiz-bee`.
- The handout branch is read-only for engineering work. Read and reference its files, but do not commit to it, alter its history, or merge it.
- Engineering work happens on dedicated branches and is proposed through separate PRs targeting `main`.
- This conversation branch contains this file only as the ongoing report, decision, and handoff archive. Do not merge it.
- Keep reports here detailed; chat responses should be concise summaries, completed non-question items, and a notification/link that this file was updated.
- Treat the work as a long-horizon maintenance programme. Make incremental, reviewable changes; do not perform broad speculative rewrites.
- During implementation, run only relevant targeted tests. Run full tests and repository-wide audits at meaningful completion points.
- Preserve independent topic definitions where their engineering assumptions or physical regimes genuinely differ. Refactor avoidable repeated scaffolding and common behavior.

## User's standing requirements

1. Refactor avoidable duplication, including repeated topic-level structures, without collapsing genuinely independent topic definitions.
2. Modernize GitHub Actions to action releases that natively use/support Node.js 24. Do not rely on GitHub's forced runtime transition as the compatibility plan.
3. Dark mode should be substantially darker: target a near-black main background around 5–10% luminance (initial palette exploration: `#0D0D0D` to `#1A1A1A`), with clearly differentiated surfaces and readable contrast.
4. Use `pending-aggregates-quiz-bee` as a read-only source for quiz-bee handouts; it may be consulted when curriculum coverage is relevant. Do not merge this branch.
5. Keep this conversation branch and its PR unmerged.

## Repository baseline (2026-11-30)

- Default branch: `main`.
- Main HEAD at initial inspection: `417750540b9c9a0d7e0122d84132232065d57d9a`.
- Main tree: `02bd3f0b8075443dbfdc19c01e828ae973973651`.
- Handout branch HEAD: `aa78083ab27483a722e4debd22c4d9156c172b63`.
- Handout branch parent is the inspected main HEAD; it adds the `pending aggregates quiz bee/` folder.
- Repository is public and the connected GitHub identity has push/admin permissions.
- No open PRs were returned by the initial open-PR search.
- The project is a native-browser-ES-module application, not a bundled application.
- Current package scripts include `test`, `test:targeted`, `audit:duplicates` (jscpd), `audit:dead-code` (knip), and `audit`.
- Current package declares Node 22 in README and development docs.
- Current workflows: `.github/workflows/tests.yml` and `.github/workflows/deploy.yml`.
- Current workflows use `actions/checkout@v4`, `actions/setup-node@v4`; tests also use `actions/upload-artifact@v4`; Pages uses `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`. setup-node config currently selects Node 22.
- Topic source lives under `src/topics/`; initial recursive tree scan returned 362 topic-related paths across Machine Design, HVAC, and Powerplant Design, plus the generated topic index. The repeated leaf-module pattern needs a careful structural audit.
- Existing documentation includes architecture, development, engineering philosophy, topic authoring, units/formulas, derivations/display, mastery, and MCQ guidance.

## Initial research notes

### Quiz-bee handouts

The handout branch contains a dedicated folder named `pending aggregates quiz bee` with PDFs. The visible inventory includes engineering economics, integral calculus, plane and spherical trigonometry, plane and solid geometry, surveying, and transportation engineering. The handout branch has not been modified.

### CI modernization

The initial workflows still target Node 22 and use older major action versions. The maintenance pass must check each action's own `action.yml` runtime and release notes, not merely assume a newer major is Node 24-native. In particular, distinguish the runtime used by the action from the Node version installed for project commands. Keep runner minimum-version requirements and action compatibility in view.

### Duplication policy

jscpd is already present as an audit command, but it is not sufficient by itself. Inspect:
- duplicated topic leaf boilerplate and repeated schema/registration patterns;
- common equation metadata and projection patterns;
- repeated tests and fixtures;
- repeated UI/CSS structures;
- duplicated control flow in core engines.

A shared abstraction is appropriate only where behavior and invariants are genuinely shared. Preserve topic-local equations, schemas, ground-truth generators, and assumptions when they represent independent physical models.

### Dark mode

Inspect the actual theme tokens, CSS cascade, component overrides, and test coverage before changing colors. Target a main near-black surface, then define progressively lighter elevated surfaces, borders, muted text, and focus/selection states. Verify contrast and ensure light mode is unchanged.

## Work log

### 2026-11-30 — Repository discovery

- Located repository `Afthen/bsme-reviewer`.
- Verified `main` and `pending-aggregates-quiz-bee` refs.
- Confirmed handout branch is a direct child of the inspected main commit.
- Inspected root layout, package scripts, workflows, documentation inventory, and topic tree.
- No engineering files have been changed in this initial discovery stage.
- Next: confirm exact Node 24-native action versions from their release manifests; inspect theme implementation and topic leaf patterns; then create a focused engineering PR from `main`.

## Engineering PRs and current status

### PR #50 — Conversation archive (never merge)

- PR: https://github.com/Afthen/bsme-reviewer/pull/50
- Branch: `conversation/continuous-improvement`
- Contains this `conversation.md` file.
- Explicitly marked as a context/archive PR that must remain unmerged.
- GitHub Actions run 46359707557 completed successfully. This PR changes documentation only; the workflow did not need to run code tests.

### PR #51 — Node 24-native CI and darker theme

- PR: https://github.com/Afthen/bsme-reviewer/pull/51
- Branch: `maintenance/node24-runtime-and-dark-theme`
- Current PR head: `2bdb9d694bae3efd4fcc11a5417407e99b15e0fb`; latest workflow-only sync run 46361096627 succeeded.
- Base: `main`, initial base SHA `417750540b9c9a0d7e0122d84132232065d57d9a`.
- Initial head: `01ff38f914e28d2e20852b33ad4a7d8237de515f`; current head after theme-surface follow-up: `ca490810aa93f7ed7912ceba40b65039a4354038`.
- Files: `.github/workflows/tests.yml`, `.github/workflows/deploy.yml`, `.nvmrc`, `package.json`, `package-lock.json`, `README.md`, `docs/development.md`, `styles/base.css`, `styles/problem.css`, `styles/modals.css`, and `styles/mcq.css`.
- Declared Node requirement is now `>=24`; `.nvmrc` is `24`; setup-node reads the same file.
- Workflow action versions selected: `actions/checkout@v6`, `actions/setup-node@v7`, `actions/upload-artifact@v7`, and `actions/deploy-pages@v5`.
- Inspected each selected action's `action.yml`; each declares `runs.using: node24`.
- The official `actions/upload-pages-artifact@v5` composite was restored after inspecting its manifest and nested dependency: it pins `actions/upload-artifact@v7`, which declares `runs.using: node24`. Test artifacts use `actions/upload-artifact@v7`. Custom tar packaging was removed to avoid duplicating the official Pages packaging behavior.
- The main background is now `#0D0D0D`, panel `#141414`, card `#1B1B1B`, hover card `#252525`, border `#2D2D2D`, and subtle border `#242424`. Text and semantic accent tokens were retained. Follow-up normalized the hard-coded surface colors in problem, modal, and MCQ stylesheets to the shared theme tokens.
- The test workflow's change selector treats docs, runtime declarations, package metadata, and workflow-only changes as not requiring a code test, but CSS changes select sidebar/mastery UI tests.
- PR workflow run 46359851699 completed successfully: Node 24.22.3, `npm ci` succeeded, and the selected `test/sidebar_view_test.js` plus `test/topic_mastery_tree_test.js` completed with 12 passed and 0 failed. The full job was skipped on the ordinary PR-open event as designed.
- Final-head full verification run 46360362393 completed successfully on `ca490810aa93f7ed7912ceba40b65039a4354038`: 721 passed / 0 failed in 319.28s; jscpd analyzed 322 files and found 61 clone pairs / 658 duplicated lines (1.79%); Knip completed successfully. The final theme commit is fully verified.
- The Pages artifact packaging is delegated to the official `actions/upload-pages-artifact@v5` composite; its nested `actions/upload-artifact@v7` action declares `runs.using: node24`. Test artifacts also use `upload-artifact@v7`.
- Full verification run 46359920950 completed successfully on the initial PR head: `npm test` reported 721 passed / 0 failed in 185.17s; jscpd analyzed 322 files (36,763 lines) and found 61 clone pairs / 658 duplicated lines (1.79%); `knip@6.49.0` completed successfully with no reported unused exports/files. This is below the existing 5% jscpd threshold but does not satisfy the user's stronger policy to refactor all avoidable duplication.
- Latest theme commit `ca490810aa93f7ed7912ceba40b65039a4354038` passed targeted UI tests again: 12 passed / 0 failed. A second full verification run 46360362393 was triggered against this final PR head and was queued at the last check.
- This PR is separate from the handout and conversation branches and targets `main`.

### PR #52 — Shared topic projection and SI/US contract repair

- PR: https://github.com/Afthen/bsme-reviewer/pull/52
- Branch: `refactor/topic-system-projection`, base `main`.
- Extracted the Powerplant-specific projector into `src/core/topic_system_projection.js`; all 12 Powerplant callers now use the shared core helper and the old Powerplant-only helper was deleted.
- Repaired seven generators that accepted `sys` but always returned SI: four HVAC topics and three diesel topics. Their physical ground-truth equations remain independent and canonical SI; only output units are projected.
- Added explicit US unit maps for each repaired topic, a focused SI/US round-trip test, and a validator assertion that every topic returns the requested system.
- Updated the targeted workflow to select the contract test for topic system changes and documented the canonical-SI projection policy in `docs/topic-authoring.md`.
- Latest targeted run 46360875445 succeeded: `test/run_hygiene_test.js`, `test/run_test.js`, and `test/topic_system_contract_test.js` produced 423 passed / 0 failed. This exercised the strengthened validator across all 60 topics in both SI and US.
- Full verification run 46360946116 completed successfully: 722 passed / 0 failed in 241.80s; jscpd analyzed 322 files and found 61 clone pairs / 658 duplicated lines (1.79%); Knip completed successfully. The full run included the latest same-unit conversion test adjustment.

## Handout inventory

The read-only branch currently exposes 35 PDF handouts, including:
- AggregatES 2023 typewritten Q&A.
- Seven May 2021 algebra sets.
- Analytic geometry and differential/integral calculus sets (including solution PDFs).
- Engineering economics.
- Plane and spherical trigonometry.
- Plane and solid geometry.
- Surveying (four parts).
- Transportation engineering.

Do not copy these PDFs into the production branch unless a later, explicit curriculum-content task requires it.

## Preliminary structural audit findings

### jscpd inventory (from full audit run 46359920950)

The 61 clone pairs are not all defects. They cluster into these review groups:
- Shared CAS/AST and unit-engine utilities: `cas/ast.js` vs `cas/units/ast.js`; repeated blocks inside `cas/units/definitions.js`, `cas/units/scales.js`, and `cas/units/analysis.js`; repeated algebra/LaTeX/derivation/relation-builder logic.
- Topic dual-system branches: `hvac/cooling_tower`, `hvac/dryers`, helical gears, pressure-vessel topics, and several shafting/stress topics contain repeated SI/US calculations. Where equations are physically identical, calculate once in canonical SI and project units at the boundary. Do not merge distinct physical assumptions.
- Shared physical relations: ideal/actual Brayton and chimney relation inventories share common fragments; factor only truly identical canonical relations.
- UI duplication: MCQ exam/study view blocks, repeated MCQ timer logic, duplicate problem-view rendering, and unit-card/unit-dial rendering helpers.
- Topic leaf structure: most topic index modules share a small manifest wrapper; this is low-volume duplication and should not be abstracted unless a factory improves validation or invariants rather than merely hiding metadata.


- The recursive source tree contains 60 actual topic `index.js` modules, 64 `schema.js` files, 64 `relations.js` files, and 61 `system.js` files. Additional `common/` helpers exist within HVAC, Machine Design, and Powerplant Design.
- Most topic entry modules follow the same metadata-object structure, with optional `categoryPath` and occasional null/missing categories. This is a possible abstraction seam, but the value of a factory must be weighed against obscuring clear, independent topic metadata.
- Existing reuse patterns are meaningful: coupling topics share base schema/relations/system state; Powerplant Design uses common flow/energy schemas, physical relations, and a system projection helper. Avoid replacing these domain-specific abstractions with a generic abstraction without checking their semantics.
- A concrete contract defect is visible in seven topic system generators: four HVAC topics (`air_properties`, `pure_outside_air`, `outside_air_with_return`, `outside_air_with_return_and_bypass`) and three diesel-engine topics (`diesel_cycle`, `diesel_engine`, `diesel_heat_balance`) accept `{ sys = "SI" }` but return `sys: "SI"` and SI units regardless of the requested system. The affected functions do not use the `sys` argument. This conflicts with the Topic Authoring contract that `createSystem({ sys })` returns the selected system and its unit map.
- `test/validator.js` calls each topic with both SI and US, but does not assert that the returned `S.sys` matches the requested system. The validator can therefore miss this contract violation. Add a focused regression assertion before repairing the generators.
- Treat this as a correctness and shared-system-projection workstream, separate from the CI/theme PR. The fix must preserve independent physical ground truth and explicitly convert only at the state projection boundary.

## Next actions

1. Complete full verification run 46360362393 on the final theme branch head and 46360946116 on the topic-projection branch.
2. Validate the Pages archive structure and deployment compatibility against the official Pages deployment contract.
3. Perform a broad duplication inventory, beginning with the repeated topic leaf modules. Classify repetition into shared structural boilerplate, repeated logic, and legitimately independent topic content before changing architecture.
4. Inspect theme usage outside the root tokens, including hard-coded colors in all stylesheets, for contrast and consistency.
5. Start a separate dual-system contract repair workstream for the seven confirmed SI-only generators, with validator regression coverage.
6. Continue updating this log with code evidence, PR links, tests, audit outcomes, decisions, and unresolved questions.

## Decisions and questions

No blocking questions have been identified yet. Decisions will be added here as they arise, with the relevant code evidence and trade-offs.


### 2026-11-30 — Follow-up verification, branch-scope audit, and next refactor

#### Branch scope verification

- PR #50 changed-file comparison against `main` returns exactly one path: `conversation.md`. Its branch snapshot necessarily inherits the repository's base tree; the PR's proposed change set is only this archive file.
- `pending-aggregates-quiz-bee` compares against `main` as 35 added files, all PDFs under `pending aggregates quiz bee/`; no application, documentation, or workflow files are changed. This branch remains untouched and read-only.
- Neither reference branch is to be merged. No PR has been merged during this work.

#### PR #52 final verification

- Full verification run 46360946116: **722 passed / 0 failed** in 241.80s.
- jscpd: 322 files, 61 clone pairs, 658 duplicated lines (1.79%).
- Knip completed successfully.
- The run's only warning was GitHub's notice that the old checkout/setup-node actions in the PR #52 base workflow are forced onto Node 24. PR #51 separately modernizes these actions with native Node 24 releases.

#### PR #53 — Thin-walled pressure vessel SI projection

- PR: https://github.com/Afthen/bsme-reviewer/pull/53
- Branch: `refactor/pressure-vessel-si-projection`
- Base: `main` (independent PR so CI can validate before PR #52 is merged).
- Converts the thin-walled cylindrical and spherical vessel generators to canonical SI calculations and uses the shared projector for US representation.
- Each vessel retains its own independent physical model and equations; only unit projection is shared.
- Extends `test/topic_system_contract_test.js` with `pv_thin_walled_cylinders` and `pv_thin_walled_spheres`.
- PR is ready for review, but its full verification is still running in workflow run 46362659910. Do not claim tests passed until the run completes successfully.
- The branch is independently based on `main` and includes a byte-identical copy of the projector proposed in PR #52 so it can be tested without merging or stacking. Once PR #52 is merged, the duplicate projector addition should disappear from the effective diff if the file content remains identical.
- Review point: confirm all mapped schema units and unit conversions (especially GPa to ksi and kN to kip) under executable tests.

#### Updated next priorities

1. Validate PR #53's two pressure-vessel conversions and run targeted contract tests, then full audit.
2. Continue the canonical SI projection review across remaining pressure-vessel topics and shafting topics, but only where the input assumptions and equations are physically equivalent. Preserve differences in material properties, geometry, load cases, and sampling distributions.
3. Inspect helical gears and HVAC cooling tower/dryers separately; their SI/US branches currently use distinct scenario values and should not be collapsed without a dimensional and physical-equivalence proof.
4. Refactor the duplicated Brayton relation inventory only after comparing relation IDs, symbols, units, assumptions, and solver dependencies.
5. Address UI clone families (MCQ exam/study, timer, problem view, unit card/dial) as a separate UI-focused PR with behavior tests.
6. Revisit CAS AST duplication only after proving the two AST grammars can share traversal primitives without coupling their semantic contracts.


#### Follow-up CI infrastructure

- Updated PR #52's `.github/workflows/tests.yml` pull-request target filter from `main` to `**` so future stacked/feature PRs can be validated when their base branch is not main.
- PR #52's workflow-only pull-request run 46362444875 passed its targeted checks: 423 passed / 0 failed.
- A push-triggered full verification run 46362436517 is still in progress against PR #52's workflow-filter update. The earlier full verification run 46360946116 already passed 722 / 0.
- PR #53 was moved to an independent main-based commit to ensure it receives the repository's default-branch CI workflow. Its full verification run 46362659910 is in progress. Do not merge either PR until it finishes and the dependency/duplicate-projector sequencing is reviewed.


### 2026-11-30 — Continuous-work instruction and PR #53 verification

#### Standing instruction from the user

The work must remain continuous; do not end a turn with a routine progress/closing response simply because tests or a subtask finished. Continue monitoring CI until terminal, inspect logs, fix failures, rerun as appropriate, and proceed with the next agreed priority. User-facing interruption is reserved for a genuine non-trivial question requiring a decision or a verified milestone where a PR has been merged and the resulting repository state has passed full tests and audit. A green run on an unmerged PR is validation evidence, not a completion milestone. Do not merge without explicit authorization.

This is now formalized in `docs/continuous-improvement-protocol.md`, proposed in [PR #54](https://github.com/Afthen/bsme-reviewer/pull/54). PR #54 is a separate documentation-only PR. The conversation archive remains limited to `conversation.md`; the handout branch remains read-only and PDF-only.

#### PR #53 final verification

- Workflow run: 46362659910 — **success**.
- Full test result: **721 passed, 0 failed** (222.24s).
- Duplication audit: 323 files; 62 clone pairs; 654 duplicated lines (1.78%).
- Dead-code audit: Knip step completed successfully.
- CI warning: this PR's main-based workflow still uses checkout/setup-node v4 from main and emits the Node 20 deprecation warning. PR #51 contains the Node 24-native action upgrades. This is an expected base-branch warning, not a test failure.
- PR #53 remains open and unmerged. The passing run does not authorize merging or constitute the user's defined milestone.

#### Current open PRs

- #50 — conversation archive only; do not merge.
- #51 — Node 24 CI and dark theme.
- #52 — shared topic-system projection and seven SI/US contract repairs; full verification run 46360946116 passed 722 / 0; later workflow-only update run 46362436517 also passed.
- #53 — thin-walled pressure-vessel SI projection; full verification run 46362659910 passed 721 / 0.
- #54 — continuous-work and branch-isolation protocol documentation; documentation-only; currently draft.

#### Next work

Continue the remaining duplicate audit families. The latest PR #53 jscpd output confirms repeated SI/US blocks across shafting topics and also reports Brayton relation overlap. Inspect shafting families first, preserving their distinct input distributions and physical assumptions; use shared projection only when dimensional and physical equivalence is proven. Then compare Brayton relation IDs, units, assumptions, and solver dependencies before extracting common inventories. Keep UI clone refactoring separate.


### 2026-11-30 — PR #55 shafting refactor started

#### PR #54 documentation protocol

- Added `docs/continuous-improvement-protocol.md` in documentation-only [PR #54](https://github.com/Afthen/bsme-reviewer/pull/54).
- Its CI run 46363476931 completed successfully.
- Updated PR descriptions #50–#53 to link to the standing continuous-work protocol and clarify that green checks on unmerged PRs are validation evidence, not completion milestones.
- Updated this archive with the exact user instruction. This branch still changes only `conversation.md`; the handout branch remains untouched and PDF-only.

#### PR #55 — Canonical SI for ASME shaft design

- PR: https://github.com/Afthen/bsme-reviewer/pull/55
- Branch: `refactor/shafting-si-projection`
- Base: `refactor/topic-system-projection` (PR #52).
- Refactors the ASME B17c transmission shaft generator so SI and US scenario-specific inputs are normalized to SI before evaluating the same equations. The original SI and US material/loading inputs are preserved as separate scenario data; US output is projected only at the representation boundary.
- Adds targeted coverage for the declared SI/US units, US input normalization, and derived US projection checks.
- Latest full workflow run 46363889625 is still in progress. Two earlier push runs were also triggered while constructing the branch; only the latest head run should be treated as validation for the final PR head.
- Do not report PR #55 tests as passed until run 46363889625 reaches success and its logs are inspected.

#### Shafting audit notes

- The nine shafting generators contain multiple repeated SI/US calculation blocks, but their input scenarios and material/load cases are not all identical. Refactoring must retain each scenario's existing source inputs and convert them into canonical SI before shared calculations; do not replace US scenario inputs with SI scenario values merely to force equal outputs.
- PR #55 establishes this pattern on ASME B17c. Next candidates for individual inspection are fatigue design, overhung design, torsional vibration, and rigidity checks. Preserve each method's own code criteria, geometry, material, load, and dynamic assumptions.


### 2026-11-30 — PR #56 shaft fatigue refactor started

- PR: https://github.com/Afthen/bsme-reviewer/pull/56
- Branch: `refactor/shafting-fatigue-si`, based on PR #52's shared projector branch.
- Converts the existing US fatigue-design material strengths and alternating/mean moments/torques to SI before running one shared set of fatigue equations.
- Retains the US and SI scenario inputs as separate values; it does not force their numerical results to match by replacing one scenario's inputs.
- Projects the resulting SI state into US units through `projectTopicSystem`.
- Adds checks for schema/SI units, US units, preserved source inputs, and projected shaft sizing.
- Latest final-head full workflow run: 46364209020 (currently in progress). Earlier push-triggered runs were also started while creating the branch; validate only the final head run and inspect its logs.


### 2026-11-30 — CI iteration policy correction

A workflow review found that the previous branch-filter update had broadened only the `push` trigger, while `pull_request.branches` still targeted `main`. That meant stacked PRs targeting PR #52 did not receive their intended targeted PR-event workflow; they instead received full audits from every feature-branch push.

Corrected `.github/workflows/tests.yml` on PR #52:
- `push` full verification is limited to `main`, so intermediate feature-branch pushes do not each launch full audits.
- `pull_request` now targets all base branches, so stacked PRs receive targeted checks on open/synchronize/reopen events.
- Full verification runs when a PR is marked ready for review and on pushes to `main`.
- Added a branch-scoped concurrency group with `cancel-in-progress: true` to supersede stale runs on the same branch.
- The new workflow update triggered targeted workflow run 46364482414 for PR #52; inspect its result.

This correction aligns the workflow with the existing policy of focused iteration tests followed by full verification at review/merge milestones. It also reduces unnecessary full-suite executions on every intermediate push.

#### Current in-progress full runs

- PR #55 final-head run 46363889625 remains in progress.
- PR #56 final-head run 46364209020 remains in progress.
- Earlier push runs on those same branches are stale intermediate commits and are not substitutes for the final-head runs.


### 2026-11-30 — PR #55 first verification failure and correction

- Initial full run 46363889625 failed with 722 passed / 1 failed. The sole failure was `pv_thin_walled_cylinders.D_i`: the PR #55 test file had accidentally carried over PR #53's pressure-vessel contract cases even though PR #55 is based on PR #52 and does not include PR #53's thin-wall implementation.
- The ASME shafting contract test itself passed in that run; the failure was an invalid test-scope overlap, not an ASME calculation failure.
- Corrected PR #55's test file to start from PR #52's own contract test and append only the ASME-specific test.
- Also synchronized PR #55's workflow file with the latest PR #52 workflow so the branch no longer runs full audits on every push and receives targeted PR-event validation.
- Final-head targeted workflow run 46364691331 is queued; intermediate push run 46364679063 was triggered before the workflow sync. Inspect the final-head targeted result, then trigger a full run on the corrected head.


#### PR #55 corrected-head targeted validation

- Final-head targeted run 46364691331 succeeded: **2 test cases passed, 0 failed** (the contract test loops through all seven base topics and checks the ASME scenario).
- Re-marked PR #55 ready for review to launch a full verification on corrected head `76e4fa3c91e7fd1cfaf1e299806a7fcb16065cd0`.
- Full verification run 46364790675 is in progress. The previous failed full run is superseded by the corrected test scope and must not be treated as the final result.

#### PR #56 current validation

- Final-head full run 46364209020 remains in progress on `091e0d35e2fec42214d2922a514f785d8b9d472d`.
- Its earlier intermediate run 46364182413 completed successfully, but only the final-head run can validate the current PR.
- Once the final-head run completes, inspect the test output and jscpd/Knip audit results before considering the refactor validated.


#### PR #53 dependency alignment

- Retargeted PR #53 from `main` to `refactor/topic-system-projection` (PR #52), its actual dependency.
- The shared `projectTopicSystem` helper is now inherited from the base branch instead of being duplicated in the PR #53 change set.
- The earlier main-based full verification run 46362659910 passed, but the new stacked diff/base must be revalidated. The current workflow trigger does not include GitHub's base-branch-edited event; trigger validation by re-marking the PR ready for review after current CI work settles.


### PR #56 verification

- Workflow run 46364209020 completed successfully on the final PR head.
- Full test result: 723 passed, 0 failed in 345.06s.
- jscpd: 322 files, 58 clone pairs, 631 duplicated lines (1.72%).
- Knip completed successfully.
- PR #56 remains open and unmerged; this is branch validation, not a merged-project milestone.


#### PR #53 branch history alignment

- Rebuilt the PR #53 head as a merge commit with PR #52's current head as first parent and the prior PR #53 head as second parent.
- The resulting PR #53 diff is now limited to the two thin-walled vessel system files and `test/topic_system_contract_test.js`; the shared projector and workflow are inherited from PR #52 rather than duplicated.
- New stacked-head targeted run 46365277082 is in progress. Full verification must follow after targeted checks pass.


#### PR #53 stacked-head validation

- Targeted workflow run 46365277082 passed (1 contract test, exercising the SI/US contract across the listed topics).
- Full verification run 46365391305 is queued for the final stacked head `03161eacc95884b2a10393d43cf60cb421064c38`.
- Do not rely on the earlier main-based run as the final result; the final stacked head must pass full tests and audit.


#### PR #55 branch alignment and targeted validation

- The earlier full verification on the PR #52 base passed: 723 passed / 0 failed in 349.79s; jscpd 61 clone pairs / 658 duplicated lines (1.79%); Knip completed successfully.
- Stacked PR #55 on PR #53 and rebuilt its branch history so it inherits PR #53's thin-wall code and PR #52's shared projector/workflow.
- PR #55's diff is now limited to `src/topics/machine_design/shafting/asme_design/system.js` and its ASME-specific additions to `test/topic_system_contract_test.js`.
- Final stacked-head targeted run 46365634191 passed: 2 passed / 0 failed.
- A full run on the final stacked head is still required. Wait for PR #53's full run 46365391305 to finish before starting another full audit, to avoid unnecessary concurrent runs.


#### PR #53 final stacked-head verification

- Final stacked-head full verification run 46365391305 passed: 722 passed / 0 failed in 273.32s.
- jscpd: 322 files, 60 clone pairs, 641 duplicated lines (1.75%).
- Knip completed successfully.
- PR #53 remains open and unmerged; it is now fully validated on its current stacked head.


### PR #57 — Remaining pressure-vessel SI projection

- PR: https://github.com/Afthen/bsme-reviewer/pull/57
- Branch: `refactor/pressure-vessel-si-systems`, based on PR #53.
- Converts ASME Section VIII shell/head and thick-walled cylinder generators to a common SI calculation path while retaining the distinct source inputs for each SI/US scenario.
- Projects completed states through `projectTopicSystem` and adds scenario-specific unit/input/formula assertions.
- Targeted run 46365999755 passed: 3 passed / 0 failed.
- PR #57 remains draft; full verification will be run after the current PR #55 full verification completes.


#### PR #54 discoverability update

- Marked documentation-only PR #54 ready for review after its initial successful CI run.
- Added a link to `docs/continuous-improvement-protocol.md` from `docs/development.md`, making the continuous-work and branch-isolation rules part of the standard development workflow documentation.
- Follow-up docs-only workflow run 46366343404 completed successfully.


#### PR #55 final stacked-head verification

- Final full verification run 46366087225 passed: 723 passed / 0 failed in 238.47s.
- jscpd: 322 files, 60 clone pairs, 641 duplicated lines (1.75%).
- Knip completed successfully.
- PR #55's final diff is limited to the ASME shafting system and its contract test addition, stacked on PR #53.
- PR #55 remains open and unmerged.


#### PR #56 branch alignment and final-head targeted validation

- Stacked PR #56 on PR #55 and rebuilt its branch history so it inherits the pressure-vessel and ASME shafting changes, avoiding overlapping edits to `test/topic_system_contract_test.js` across independent PRs.
- PR #56's diff is now limited to the fatigue-design system and its fatigue-specific contract test addition.
- Final-head targeted run 46366704767 passed: 3 passed / 0 failed.
- Full verification is now running on final head `01124fa1d4c4913d54473a680dbf2d1dbe7397f4`.


#### PR #57 dependency alignment

- Stacked PR #57 on PR #56 and rebuilt its branch history so it inherits the thin-wall, ASME shaft, and fatigue changes. This serializes additions to `test/topic_system_contract_test.js` and keeps each PR diff focused.
- PR #57's diff is limited to the ASME shell/head system, thick-walled cylinder system, and their two contract test additions.
- Final-head targeted run 46366910332 is in progress.
- PR #56 final-head full verification run 46366802147 is also in progress.


### PR #58 — Shared SI/US relation-unit helper

- PR: https://github.com/Afthen/bsme-reviewer/pull/58
- Branch: `refactor/relation-system-units`, based on PR #52.
- Extracted the repeated SI/US required-unit and formula-variant object into `systemUnitVariants` in `src/core/relation_builder.js`.
- Replaced six local helper implementations in actual/ideal Brayton, chimney, flat-plate solar, solar PV, and wind relations. The wind-specific US formula and canonical-TeX overrides remain supported.
- Added `equation_model_test.js` coverage for standard and custom US variants.
- Initial targeted run 46367242730 failed during registry generation because the PV and wind relation files had an additional `compileRelations` import shape; the shared helper imports were missed. Corrected both imports.
- Final-head targeted run 46367307890 is in progress; inspect its result before considering the helper refactor validated.


#### PR #56 final stacked-head verification

- Final full verification run 46366802147 passed: 724 passed / 0 failed in 268.31s.
- jscpd: 322 files, 57 clone pairs, 614 duplicated lines (1.68%).
- Knip completed successfully.
- PR #56 remains open and unmerged; its final diff is limited to fatigue design and its contract test addition.


#### PR #58 final-head targeted validation

- After correcting the solar PV and wind imports, targeted workflow run 46367307890 passed: 245 passed / 0 failed.
- PR #58 was marked ready for review. Final-head full verification run 46367559787 is in progress.

#### PR #57 full verification

- Final stacked-head full verification run 46367497435 is in progress after the successful targeted run 46366910332 (5 passed / 0 failed).


### PR #59 — Overhung shaft canonical SI projection

- PR: https://github.com/Afthen/bsme-reviewer/pull/59
- Branch: `refactor/shafting-overhung-si`, stacked on PR #57.
- Normalizes each scenario's own mass, geometry, gravity, material, torque, and allowable-deflection inputs to SI before evaluating the strength, rigidity, and critical-speed equations.
- Projects the completed state to SI/US output with `projectTopicSystem`.
- Adds contract checks for source inputs, unit maps, projected weight, section properties, and tip deflection.
- Final-head targeted workflow run 46367907342 is queued/in progress; no result is claimed yet.


#### PR #59 targeted test correction

- Initial targeted run 46367907342 failed one assertion in the new test: it compared the converted mass (kg) directly to the US numeric input (260 lbm). The implementation output was dimensionally correct; the expected value was corrected to convert 260 lbm to kg before comparison.
- The final-head targeted run after this correction is pending; no pass is claimed yet.


#### PR #57 final stacked-head verification

- Final full verification run 46367497435 passed: 726 passed / 0 failed in 259.99s.
- jscpd: 322 files, 55 clone pairs, 575 duplicated lines (1.58%).
- Knip completed successfully.
- PR #57 remains open and unmerged; its final diff is limited to the ASME shell/head and thick-walled cylinder systems plus their contract tests.


#### PR #59 final-head targeted validation

- Final-head targeted run 46368009795 passed: 6 passed / 0 failed.
- Final-head full verification run 46368162106 is in progress.


### PR #58 verification

- Workflow run 46367559787 passed: 723 tests passed, 0 failed in 362.04s.
- jscpd reported 322 files, 59 clone pairs, and 636 duplicated lines (1.73%).
- Knip completed successfully.
- Compared with PR #52 baseline, this is 2 fewer clone pairs and 22 fewer duplicated lines.
- PR #58 remains open and unmerged.


#### PR #59 final verification

- Final full verification run 46368162106 passed: 727 passed / 0 failed in 367.49s.
- jscpd: 322 files, 55 clone pairs, 575 duplicated lines (1.58%).
- Knip completed successfully.
- PR #59 remains open and unmerged; its overhung-shaft refactor is fully validated on the current head.


### PR #60 — Torsional vibration canonical SI projection

- PR: https://github.com/Afthen/bsme-reviewer/pull/60
- Branch: `refactor/shafting-torsional-vibration-si`, stacked on PR #59.
- Normalizes the separate SI/US rotor masses, radii, shear modulus, shaft diameters, and segment lengths to SI before the shared inertia, stiffness, natural-frequency, nodal-position, and torsional-stress calculations.
- Projects the completed state to US units through `projectTopicSystem` and adds input/derived-result contract checks.
- Final-head targeted workflow run 46369166560 is queued; no result is claimed yet.


#### PR #60 final-head targeted validation

- Final-head targeted run 46369166560 passed: 7 passed / 0 failed.
- Final-head full verification run 46369297428 is in progress.


### Protected branch scope recheck

- PR #50 still changes exactly one file: `conversation.md`.
- `pending-aggregates-quiz-bee` still compares to `main` as 35 added files, and all 35 are PDFs. No other files or folders are changed on that branch.

## New feature and performance track — 2026-11-30

The user authorized adding the following work alongside all current engineering PRs. Do not discard, replace, close, or merge the existing work as a side effect.

### Portable, mergeable mastery

- Keep mastery entirely on-device; no accounts, hosted database, or synchronization service.
- Retain manual JSON export/import, but change import from replacement to an idempotent merge.
- Merge across devices, append independent progress, deduplicate repeated imports and overlapping snapshots, and preserve the existing mastery model/decay semantics.
- Protect the current local profile from malformed or partially valid imports; validate before committing any changes.
- Audit the current payload because it contains generated-problem mastery and a separate MCQ mastery store. Preserve their architectural separation.

### Alien conversion-factor exclusions and alternate derivations

- Allow students to flag individual conversion factors/constants in a solution derivation as alien; allow multiple exclusions per step.
- Persist exclusions in mastery/profile data and expose a dedicated UI to review and unflag them.
- Add an opt-in “find different solution” / retry action for the current step.
- Search for a valid alternative derivation that avoids every flagged factor, minimizing path length (fewest conversion operations first, with deterministic tie-breaking).
- If all valid paths are excluded, report that no alternative exists; never silently reuse a flagged factor.
- Treat unit conversion as a graph/representation problem; preserve exact dimensional, quantity-kind, affine-temperature, and unit-registry contracts. Constant-ratio paths (for example, via an intermediate pressure reference) may be candidates only when dimensionally and numerically exact and represented in the registry/shared conversion model, not as topic-specific hardcoded formula constants.

### Constant classification and mastery fading

- Audit and document the current behavior before changing it.
- Current code inspection shows problem_gen.js filters a path.givens constant out of statementGivens when its const_ mastery reaches FADING_THRESHOLD. problem_view.js records mastery evidence for constants referenced by solution steps. Add regression tests proving this behavior.
- Distinguish exact/defining physical constants from variable physical parameters (also described as empirical/material-property parameters). Gravity is a local environmental parameter, not a universal physical constant; specific heats are condition-dependent material properties.
- Only variable/empirical parameters may be eligible as generated deliverables. Exact defining constants must never be chosen as answer goals.
- Before making a parameter goal-eligible, verify that the topic/system generator samples it and recomputes dependent state consistently; do not merely relabel a fixed registry value.

### Performance track

- Profile before optimizing; measure problem generation, derivation analysis, KaTeX/DOM rendering, animation/frame pacing, startup/lazy loading, and test runtime separately.
- Add repeatable benchmarks with median/p95 measurements and fixed seeds/cases.
- Evaluate constrained-device simulation (prefer Chromium DevTools CPU throttling where available; otherwise document a reproducible single-core/CPU-quota method). Keep correctness tests intact; do not trade coverage or numerical correctness for speed.
- Prioritize mobile frame pacing and avoid expensive layout/paint animation patterns; honor reduced-motion preferences.
- Optimize the full pipeline only where profiling identifies real bottlenecks.

### Sequencing and boundaries

- Preserve the existing unmerged engineering PR stack, including the currently running PR #60 verification.
- Implement this as separate, reviewable engineering PRs based on the latest validated engineering stack, not in the conversation archive branch.
- Keep this branch's only changed path as conversation.md.
- Keep pending-aggregates-quiz-bee read-only and PDF-only.
- Do not merge any PR without explicit user authorization. A green unmerged PR is validation, not a completion milestone.
- Continue monitoring CI until tests finish; do not send a closing/status-only response. User-facing turn boundaries are reserved for a genuine non-trivial decision/question or a verified merge + full-test + audit milestone.


#### PR #60 final verification

- Final full verification run 46369297428 passed: 728 passed / 0 failed in 318.31s.
- jscpd: 322 files, 53 clone pairs, 558 duplicated lines (1.53%).
- Knip completed successfully.
- PR #60 remains open and unmerged; the torsional-vibration canonical SI refactor is fully validated on the current head.


### Validated PR dependency graph and next decision

All current PRs remain open and unmerged. Current dependency chain:

- PR #51 — Node 24-native CI and dark theme (main-based).
- PR #54 — continuous-work and branch-isolation documentation (main-based).
- PR #52 — shared topic system projection and seven SI/US repairs (main-based; CI trigger/concurrency policy included).
- PR #53 — thin-walled pressure vessels (based on #52).
- PR #55 — ASME shaft design (based on #53).
- PR #56 — shaft fatigue design (based on #55).
- PR #57 — ASME shells/heads and thick-walled cylinders (based on #56).
- PR #59 — overhung shaft design (based on #57).
- PR #60 — torsional vibration (based on #59).
- PR #58 — shared SI/US relation-unit helper (based on #52; independent of the pressure-vessel/shafting stack).
- PR #50 — conversation archive only; must remain unmerged.

The read-only `pending-aggregates-quiz-bee` branch remains separate with 35 PDF files only and must not be merged or modified.

#### Validation state

- PR #51: full verification passed (721 / 0); action manifests checked for native Node 24.
- PR #52: full verification passed (722 / 0); Knip and duplication audit passed.
- PR #53: final stacked full verification passed (722 / 0).
- PR #55: final stacked full verification passed (723 / 0).
- PR #56: final stacked full verification passed (724 / 0).
- PR #57: final stacked full verification passed (726 / 0).
- PR #58: full verification passed (723 / 0); duplication audit improved against PR #52 baseline.
- PR #59: final stacked full verification passed (727 / 0).
- PR #60: final stacked full verification passed (728 / 0).
- PR #54: documentation-only workflow succeeded; PR #50 archive updates also pass their workflow.

#### Remaining refactor candidates

- Shafting rigidity/deflection and static combined-strength modules.
- Remaining cooling tower/dryer and helical-gear SI/US branches where input assumptions can be normalized without changing their intended scenarios.
- UI duplication families (MCQ exam/study, timer, problem view, unit card/dial).
- CAS AST overlap only after proving the grammars can safely share traversal primitives.

#### Merge sequencing note

If the user authorizes merging, PR #51 and PR #54 can be considered independently; merge PR #52 only after deciding how to incorporate PR #51's Node 24 workflow changes, then merge the stacked chain in dependency order (#53, #55, #56, #57, #59, #60). PR #58 can follow #52 independently. PR #50 and the handout branch remain excluded. After each authorized merge, run full tests and repository audit on the resulting target branch before reporting that PR as a completed milestone.


#### PR #60 final verification

- Final-head full verification run 46369297428 passed: 728 passed / 0 failed in 318.31s.
- jscpd: 322 files, 53 clone pairs, 558 duplicated lines (1.53%).
- Knip completed successfully.
- PR #60 remains open and unmerged; it is the current top of the engineering stack.

#### Constant-hiding behavior audit

- Verified in `src/core/problem_gen.js`: mastered constants in `path.givens` are omitted from `statementGivens` when `getMastery({ id: \`const_\${g}\` }) >= FADING_THRESHOLD`.
- Verified in `src/ui/problem_view.js`: constant mastery evidence is recorded when a solution step is answered or revealed.
- Existing regression test in `test/run_test.js` (“Recall mode: isConstant givens are recorded and omitted from statement at high mastery”) exercises this behavior. Add more focused edge-case tests as part of the constant-classification work.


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
