# Development Workflow

## Requirements and local setup

- Use Node.js 24 for development and verification.
- The application uses native browser ES modules; there is no bundler.
- KaTeX is loaded from a CDN.
- Generated-problem progress and the active session use browser `localStorage`; imported MCQ banks use `IndexedDB`.

From the repository root:

~~~bash
npm run gen:registry
python3 -m http.server
~~~

Open http://localhost:8000.

## Common commands

| Command | Purpose |
|---|---|
| `npm test` | Sanitize MCQ data, regenerate registries, and run the test suites. |
| `npm run audit` | Run tests, duplicate-code scan, and dead-code scan. |
| `npm run gen:registry` | Regenerate topic and MCQ registries from source folders. |
| `npm run clean:mcqs` | Sanitize repository MCQ banks. |

Generated registries are derived files. Edit source topic leaves or MCQ sets, then regenerate.

### Real-app browser interaction testing

Use Playwright with Chromium to exercise the actual application page and its real controls—not only isolated DOM fixtures. The browser workflow covers app-mode changes, Study setup, generated problem solving, equation identification, MCQ, unit conversion, refresh/resume, and the problem unit-converter overlay.

Local setup and execution (Node.js 24 required):
```sh
npm ci
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
node scripts/verify_equation_selection_browser.js
node scripts/verify_study_persistence_browser.js
```

Each script starts its own local static server and launches Chromium. The Playwright suite should be extended whenever a learner-facing interaction or state transition changes; test the actual click path, visible state, refresh/recovery, and desktop/mobile behavior where relevant.

### Equation-identification UI verification

Treat equation identification as a learner-owned decision, not a DAG gate that reveals the only valid next button. Keep eligible candidates selectable; assess an explicit equation/output-variable proposal and explain missing prerequisites, redundancy, output mismatch, and target irrelevance. Exercise KaTeX fallback, malformed expressions, multiple targets, branching/convergent dependencies, alternate paths, persisted partial selections, and narrow mobile layouts.

For multi-step numerical problems, attack knowledge-state isolation. Every learner-visible representation of a solution—not only its numeric substitutions—must respect demonstrated knowledge. A derivation may substitute only explicit givens and correctly answered values. If the generated relation uses an unanswered ancestor, find an independent relation that derives the current target from demonstrated knowledge; never substitute the hidden ancestor's ground-truth value or leave the original dependency graph visible when an alternate relation is selected. If no independent path exists, a correct downstream answer may infer its necessary visible ancestors, but only after checking the DAG and only when no independent relation is available. Verify both cases, transitive prerequisites, alternate paths, partial answers, undo/refresh persistence, and that the converter starts at 1 with no API accepting the hidden answer.

## Real-app visual acceptance

For visual work, verify both isolated fixtures and the real application. Open the actual app, exercise the real user workflow that consumes the changed subsystem, generate representative and adversarial states through the normal data path, and capture/review desktop and mobile screenshots. Fixture-only screenshots, static mockups, SVG/source inspection, and automated DOM assertions are insufficient on their own. Confirm that the app displays the intended current state (not stale, fallback, or fixture-only content), and inspect layout, geometry, text, clipping, overflow, and interaction state in rendered pixels. If a defect is found, fix the shared cause and repeat the app-level capture.
## Change workflow

1. **Locate and read:** Use the skeleton, `OUTLINE`, or `GREP` to find the relevant implementation, then read the actual source.
2. **Understand the contract:** Inspect related topic data, shared registries, call sites, and tests. Use specialized diagnostics only when they help distinguish likely causes.
3. **Design before coding:** Establish the root cause, invariant, affected modules, and regression test. Stay in planning mode until implementation is explicitly authorized.
4. **Patch the actual source:** Read the exact target before constructing a patch. The context tool inspects; it does not modify files.
5. **Iterate with targeted tests only:** While implementation is in progress, run only the narrowest relevant tests. Do not run the full suite during ordinary iteration.
6. **Final verification on the PR:** Targeted tests run on every PR update. The full job runs on `main` pushes, when a non-draft PR is opened/reopened or marked ready for review, and through `workflow_dispatch` with `test_files` left blank. After the final code commit to a PR, dispatch **BSME Reviewer Tests** on that PR branch with a blank `test_files` input; verify the run's head SHA exactly matches the PR head. If another commit is pushed afterward, dispatch the full run again. The PR is merge-eligible only after that exact-head full `npm run audit` run and all required audits reach a terminal green state. Intermediate `synchronize` events do not run the full suite.
7. **Parallelize independent PR verification:** Separate PR branches may run their full verification concurrently. Do not serialize them behind a full verification already running on `main`.
8. **Merge cadence:** Merge each dependency-ready PR as soon as its own exact-head full verification is green. After each merge, let the normal `main` push workflow run, but do not wait for that run to finish before merging another independently verified PR. Preserve dependency order and re-check each remaining PR's base/head diff after every integration.
9. **Handle main-branch results:** Monitor the accumulating `main` runs. A pending main run is not a merge gate for another independently green PR. If a main run later fails, inspect whether it exposes an integration regression or shared failure; pause affected merges and fix the root cause. Once the queue of PRs is drained, allow the latest `main` full verification to finish and confirm the final integrated state is green.
10. **Return to targeted iteration on failure:** If a PR's full verification fails, diagnose with targeted tests, fix the root cause, and rerun its full verification only after the fixes are complete. Repeat until all required checks are green.
11. **Re-read documentation before every commit:** Immediately before committing, re-read the current product README from the product worktree, this playbook, `playbooks/engineering-philosophy.md`, and all affected product-domain reference documentation from the same exact `origin/main` base. Check the final diff against those rules.
12. **Report accurately:** State what changed, which tests and audits ran, their results, and anything not verified.

Partial edits use `DIFF path/to/file` fences with `<<<<`, `====`, and `>>>>` hunks. Full replacements use a `FILE:` header; deletions use `DELETE:`. The patch parser and applier in `scripts/lib/` define the exact format. Do not claim a patch was applied unless it was actually run and verified.

## Problem-generation invariants

Problem generation follows a physical-state contract:

1. Construct a valid source system and preserve its canonical values.
2. Sample display units without changing physical meaning.
3. Neatify givens only when the candidate preserves every applicable domain, relation, and full-state invariant.
4. Recompute reachable dependent values from the selected givens.
5. Validate the final state and solution path before exposing the problem.

A relation may declare multi-variable linear constraints using `terms: [{ variable, coefficient }]` and `equals`. Every term is normalized to the first term's canonical unit before the residual is evaluated. The default tolerance is scale-relative; an explicit tolerance is expressed in that same canonical unit. These constraints must be checked whenever all referenced state values are available—even when some terms are not selected as givens—because stale derived values can otherwise make a seemingly valid snap physically inconsistent.

For each physical relation, test both impossible configurations that must be rejected and unusual valid configurations that must remain accepted. Include SI, US, mixed-unit, boundary, and seeded randomized cases. Use an independent domain-law oracle (for example, normalize a bearing span to millimetres and verify `a+b=L`) rather than relying only on the generator's own validator. Preserve every discovered counterexample as a regression.

## Tests and audits

Use Node.js 24.

~~~bash
# Focused regression
node --test test/<relevant_test>.js

# Full test suite
npm test

# Full repository verification
npm run audit
~~~

Use the narrowest relevant test while iterating. Before completion, run `npm test`; run `npm run audit` when a full repository audit is required. Never hide a failing test by renaming, skipping, weakening, or deleting it. Bug fixes should include regression coverage.

## Adversarial verification (mandatory)

Do not stop at the happy path or at tests that mirror the implementation. For every changed subsystem, identify its assumptions and actively try to make them fail. Choose attacks appropriate to the domain: boundary and extreme values, zero/near-zero values, sign reversals, precision and overflow limits, malformed/missing/duplicated data, contradictory or underdetermined states, reordered operations, repeated calls, interrupted workflows, concurrency, and recovery after partial failure.

Use an independent oracle wherever possible: domain equations, dimensional analysis, independently calculated expected values, metamorphic properties (translation/rotation/reflection/scale invariance), or a separately implemented reference. A test that only repeats the implementation's own algorithm is weak evidence. Include both invalid cases that must be rejected and unusual but valid cases that must remain accepted; adversarial testing must not turn into over-restrictive validation.

When an attack succeeds, preserve the exact failing input/sequence, fix the shared invariant or architectural boundary, and add a regression test. Do not patch only the triggering example or relax the test to get a green result. Record which attack classes were attempted, their outcomes, and meaningful blind spots. Surviving a documented attack set increases confidence; no finite test set proves absolute robustness.

The test suite covers topic/schema hygiene, algebra and solver behavior, registry-backed unit-conversion activities and mastery, numerical ground truth, derivation rendering, formula and MCQ mastery, repository context tools, and Study UI/session models. Test files and the current runner are the authoritative inventory.

## Definition of done

- [ ] The root cause is addressed without violating architecture or data contracts.
- [ ] New or changed equations, units, schemas, and topic metadata follow the documented rules.
- [ ] Ground truth remains independent of the solver.
- [ ] Relevant regression tests are added or updated.
- [ ] Targeted tests pass during iteration; full verification passes after implementation is complete.
- [ ] If full verification failed, targeted iteration resumed before the final full run.
- [ ] The README and relevant documentation were re-read immediately before each commit.
- [ ] No tests are skipped, weakened, or removed to obtain a green run.
- [ ] No dead code or avoidable duplication is introduced.
- [ ] Documentation remains aligned with implementation.
- [ ] The commit uses Conventional Commits.

## Commit convention

Use `type(scope): short description`.

Common types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.

Common scopes: `core`, `ui`, `topic:<name>`, `mcq`, `mastery`.

## Merged-branch cleanup

The executable cleanup workflow and planner live on `main`; this section is the canonical policy for operating them.

- Do not rely on GitHub's broad automatic-delete-head-branches setting. It does not enforce this repository's stacked-PR dependency checks.
- The executable workflow is `.github/workflows/merged-branch-cleanup.yml`, implemented by `scripts/merged_branch_cleanup.js`.
- A same-repository PR merged into `main` triggers an immediate run scoped to that PR's source branch. Unmerged PRs and fork-source merge events do not trigger deletion.
- A scheduled sweep runs every Monday at 03:17 UTC (11:17 AM Asia/Manila). It considers all eligible historical branches, including stacked child branches whose full merge chain has since reached `main`.
- Manual workflow dispatch defaults to `dry_run=true`. Inspect the Actions job summary first; choose `dry_run=false` only to execute the deletion.
- A branch is eligible only when its current remote tip exactly matches the head SHA of a successfully merged PR from this repository, the PR's target is verified as integrated into the default branch, no open PR uses the branch as either head or base, and GitHub does not report the branch as protected.
- For a stacked PR, every child-to-parent link must be proven by GitHub's commit comparison: the child's merge commit must be contained in the parent PR's final head, and that parent PR must subsequently be merged along a chain that reaches `main`. Missing or ambiguous evidence fails closed.
- Reserved branches are `main`, `ai/operating-system`, `conversation/continuous-improvement`, and `pending-aggregates-quiz-bee`. All `ai/*` branches are retained.
- Before deletion, the workflow refreshes the branch tip/protection state and rechecks open PR dependencies. It deletes only with Git's exact-SHA lease:
  `git push --force-with-lease=refs/heads/<branch>:<expected-sha> origin :refs/heads/<branch>`.
  A moved ref is rejected by Git; branch-protection or repository-rule rejections are reported as skipped. Never replace this with an unconditional ref deletion.
- The workflow requires `contents: write` and `pull-requests: read`. Repository Actions settings must permit a read/write `GITHUB_TOKEN`; if they do not, the workflow must fail visibly rather than introducing a personal access token.
- Keep cleanup idempotent. No PR closure status alone authorizes deletion, and no branch should be deleted while an open PR depends on it.
